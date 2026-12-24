/** Bản chơi thử không cần tài khoản hay máy chủ. */
import { play } from "./app.js";
import { browserStore, local } from "./source.js";
void play(local(browserStore()));
