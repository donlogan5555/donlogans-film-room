import {sqliteTable,text,real,integer,index} from "drizzle-orm/sqlite-core";
export const guests=sqliteTable('visitors',{
  session:text('session').primaryKey(),
  badge:text('badge').notNull().unique(),
  x:real('x').notNull(),
  z:real('z').notNull(),
  yaw:real('yaw').notNull(),
  seen:integer('seen').notNull()
});

export const chessTables=sqliteTable('chess_tables',{
  id:integer('id').primaryKey(),
  version:integer('version').notNull(),
  state:text('state').notNull()
});
export const chessPlayers=sqliteTable('chess_players',{
  id:text('id').primaryKey(),
  name:text('name').notNull().unique(),
  rating:integer('rating').notNull(),
  wins:integer('wins').notNull(),
  draws:integer('draws').notNull(),
  losses:integer('losses').notNull()
}, t=>[index('chess_standings').on(t.rating,t.wins,t.name)]);

export const soccerPitch=sqliteTable('soccer_pitch',{
  id:integer('id').primaryKey(),
  version:integer('version').notNull(),
  state:text('state').notNull()
});
