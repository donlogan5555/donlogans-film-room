import {sqliteTable,text,real,integer} from "drizzle-orm/sqlite-core";
export const guests=sqliteTable('visitors',{
  session:text('session').primaryKey(),
  badge:text('badge').notNull().unique(),
  x:real('x').notNull(),
  z:real('z').notNull(),
  yaw:real('yaw').notNull(),
  seen:integer('seen').notNull()
});
