import { admin } from './admin';
import { app } from './app';
import { arena } from './arena';
import { legal } from './legal';
import { seo } from './seo';
import { server } from './server';
import { ukos } from './ukos';

export const messages = { ...app, ...arena, ...admin, ...legal, ...ukos, ...seo };
export const serverMessages = server;
