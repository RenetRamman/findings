import { APP_NAME, APP_VERSION } from "../lib/app-info.js";

export function App() {
  return (
    <main>
      <h1>{APP_NAME}</h1>
      <p>
        Bootstrap shell for the recruitment findings explorer (v{APP_VERSION}).
        Search and detail views will land in a later milestone.
      </p>
    </main>
  );
}
