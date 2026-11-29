// Copy the built index.html to 404.html. Netlify and Vercel serve 404.html with a
// real 404 status for unknown URLs, and the React app renders its NotFound page.
import { copyFile } from "node:fs/promises";

await copyFile("dist/index.html", "dist/404.html");
console.log("404.html written");
