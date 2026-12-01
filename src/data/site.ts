import game from './game.json';
import gallery from './gallery.json';
import site from './site.json';
import { paths } from './routes';

export { paths };
export type Page = keyof typeof paths;
export const pages = { ...site.pages, gallery, game };
