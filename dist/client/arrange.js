// Only the slot order is edited here. The room receives a copy when Save is pressed.
export function createEditor({rows, catalog, defaults, art, onSave, onClose, linkFor}) {
  const items = new Map(catalog.map(item => [item.id, item]));
  const covers = new Map(), slots = [], shelves = [], history = [];
  const dialog = document.createElement('dialog');
  dialog.id = 'arrange';
  dialog.setAttribute('aria-labelledby', 'arrangeTitle');
  dialog.setAttribute('aria-describedby', 'arrangeHint');
  dialog.innerHTML = `
    <div class="arrange-top">
      <h2 id="arrangeTitle" tabindex="-1" autofocus>Arrange shelves</h2>
      <button data-undo title="Undo the last change (Ctrl or ⌘ + Z)">
        <svg aria-hidden="true"><use href="#return"/></svg>Undo
      </button>
      <button data-reset title="Restore the original arrangement. You can undo this.">Reset</button>
    </div>
    <p id="arrangeHint" role="status"></p>
    <div class="arrange-tabs" role="group" aria-label="Choose shelves">
      <button aria-controls="arrangeLeft">Left shelves</button>
      <button aria-controls="arrangeRight">Right shelves</button>
    </div>
    <div class="arrange-stage">
      <section id="arrangeLeft" aria-label="Left shelves"><h3>Left shelves</h3></section>
      <section id="arrangeRight" aria-label="Right shelves"><h3>Right shelves</h3></section>
    </div>
    <div class="arrange-bottom">
      <p>Save in this browser or share a link with friends.</p>
      <button data-copy title="Copy a link to this layout, including unsaved changes">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7 .5l3-3a5 5 0 0 0-7-7L11 5.5M14 11a5 5 0 0 0-7-.5l-3 3a5 5 0 0 0 7 7l2-2"/></svg>
        <span aria-live="polite">Copy link</span>
      </button>
      <button data-cancel>Cancel</button>
      <button data-save>Save</button>
    </div>
    <label class="arrange-manual" hidden>Copy this link to share your shelves
      <input aria-label="Link to this layout" readonly>
    </label>`;
  document.body.append(dialog);
  const find = selector => dialog.querySelector(selector);
  const stage = find('.arrange-stage'), hint = find('#arrangeHint');
  const tabs = [...dialog.querySelectorAll('.arrange-tabs button')];
  const banks = [...stage.children];
  const undo = find('[data-undo]'), reset = find('[data-reset]');
  const copy = find('[data-copy]'), copyLabel = find('[data-copy] span');
  const manual = find('.arrange-manual'), link = find('input');
  let order, picked = null, over = null, dragging = null, copyTimer;
  const title = index => items.get(order[index]).title;

  function showBank(bank) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-pressed', i === bank);
      banks[i].classList.toggle('current', i === bank);
    });
  }
  function preview(index = null) {
    over = index;
    const source = dragging ?? picked;
    hint.classList.toggle('chosen', source !== null);
    if (source !== null) {
      hint.textContent = index !== null && source !== index
        ? title(source) + '  ↔  ' + title(index)
        : title(source) + '  ·  Choose another cover to swap.';
    } else if (index !== null) {
      const item = items.get(order[index]);
      hint.textContent = [item.title, item.year, item.format].filter(Boolean).join('  ·  ');
    } else {
      hint.textContent = 'Select two covers to swap them, or drag one onto another.';
    }
  }
  function clearCopy() {
    clearTimeout(copyTimer);
    manual.hidden = true;
    copyLabel.textContent = 'Copy link';
    copy.classList.remove('copied');
  }
  function paint(message) {
    picked = null;
    clearCopy();
    slots.forEach((button, index) => {
      const id = order[index], item = items.get(id);
      button.setAttribute('aria-pressed', 'false');
      if (button.dataset.id === id) return;
      button.dataset.id = id;
      button.title = item.title;
      button.setAttribute('aria-label', item.title + ', ' + button.dataset.place);
      if (!covers.has(id)) covers.set(id, art(id) || document.createTextNode(item.title));
      button.replaceChildren(covers.get(id));
    });
    undo.disabled = !history.length;
    reset.disabled = order.every((id, i) => id === defaults[i]);
    preview();
    if (message) hint.textContent = message;
  }
  function swap(a, b) {
    if (a === b) return;
    const message = 'Swapped ' + title(a) + ' and ' + title(b) + '.';
    history.push(order);
    order = order.slice();
    [order[a], order[b]] = [order[b], order[a]];
    paint(message);
  }
  function choose(index) {
    if (picked !== null && picked !== index) return swap(picked, index);
    picked = picked === index ? null : index;
    slots[index].setAttribute('aria-pressed', picked !== null);
    preview();
  }

  // Keep keyboard focus on physical slots even when their covers change.
  function move(event, row, column) {
    let r = row, c = column;
    switch (event.key) {
      case 'Home': c = 0; break;
      case 'End': c = rows[r] - 1; break;
      case 'ArrowLeft':
        if (c > 0) c--;
        else if (r >= 5) { r -= 5; c = rows[r] - 1; }
        break;
      case 'ArrowRight':
        if (c + 1 < rows[r]) c++;
        else if (r < 5) { r += 5; c = 0; }
        break;
      case 'ArrowUp':
      case 'ArrowDown': {
        const next = row + (event.key === 'ArrowUp' ? -1 : 1);
        if (Math.floor(next / 5) === Math.floor(row / 5)) {
          r = next;
          c = Math.floor((column + .5) * rows[r] / rows[row]);
        }
        break;
      }
      default: return;
    }
    event.preventDefault();
    showBank(Math.floor(r / 5));
    shelves[r].children[c].focus();
  }

  function endDrag() {
    if (dragging === null) return;
    slots[dragging].classList.remove('dragging');
    dragging = null;
    stage.querySelector('.destination')?.classList.remove('destination');
    preview();
  }
  rows.forEach((count, row) => {
    const bank = Math.floor(row / 5), number = row % 5 + 1;
    const shelf = document.createElement('div');
    shelf.className = 'arrange-shelf';
    shelf.style.setProperty('--count', count);
    shelves.push(shelf);
    banks[bank].append(shelf);
    for (let column = 0; column < count; column++) {
      const index = slots.length;
      const button = document.createElement('button');
      slots.push(button);
      shelf.append(button);
      button.dataset.place = `${bank ? 'right' : 'left'} shelf ${number}, position ${column + 1}`;
      button.tabIndex = number === 1 && !column ? 0 : -1;
      button.onclick = () => choose(index);
      button.onfocus = () => {
        banks[bank].querySelector('[tabindex="0"]').tabIndex = -1;
        button.tabIndex = 0;
        showBank(bank);
        preview(index);
      };
      button.onblur = () => { if (over === index) preview(); };
      button.onkeydown = event => move(event, row, column);
      button.onpointerenter = e => { if (e.pointerType !== 'touch') preview(index); };
      button.onpointerleave = () => { if (over === index) preview(); };
      button.draggable = true;
      button.onpointerdown = e => { button.draggable = e.pointerType !== 'touch'; };
      button.ondragstart = event => {
        dragging = index;
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', title(index));
        button.classList.add('dragging');
        preview();
      };
      button.ondragover = event => {
        if (dragging === null) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        if (dragging !== index) button.classList.add('destination');
        if (over !== index) preview(index);
      };
      button.ondragleave = () => button.classList.remove('destination');
      button.ondrop = event => {
        if (dragging === null) return;
        event.preventDefault();
        const from = dragging;
        endDrag();
        swap(from, index);
      };
      button.ondragend = endDrag;
    }
  });
  tabs.forEach((tab, index) => {
    tab.onclick = () => showBank(index);
    tab.ondragenter = () => { if (dragging !== null) showBank(index); };
  });
  undo.onclick = () => {
    if (!history.length) return;
    order = history.pop();
    paint('Last change undone.');
  };
  reset.onclick = () => {
    history.push(order);
    order = defaults.slice();
    paint('Original layout restored. Choose Undo to go back.');
  };
  copy.onclick = async () => {
    clearCopy();
    const snapshot = order, url = linkFor(order.slice());
    try {
      await navigator.clipboard.writeText(url);
      if (!dialog.open || snapshot !== order) return;
      copyLabel.textContent = 'Copied!';
      copy.classList.add('copied');
      copyTimer = setTimeout(clearCopy, 3000);
    } catch {
      if (!dialog.open || snapshot !== order) return;
      manual.hidden = false;
      link.value = url;
      link.focus();
      link.select();
    }
  };
  link.onclick = () => link.select();
  find('[data-cancel]').onclick = () => dialog.close();
  find('[data-save]').onclick = () => {
    if (onSave(order.slice())) dialog.close();
    else hint.textContent = 'Couldn’t save in this browser. Copy the link to keep your layout.';
  };
  dialog.onkeydown = event => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.shiftKey) {
      event.preventDefault();
      undo.click();
    }
  };
  dialog.onclose = () => {
    endDrag();
    clearCopy();
    onClose();
  };
  function open(initial) {
    if (dialog.open) return;
    order = initial.slice();
    history.length = 0;
    showBank(0);
    paint();
    dialog.showModal();
    stage.scrollTop = 0;
  }
  return {open, isOpen: () => dialog.open};
}
