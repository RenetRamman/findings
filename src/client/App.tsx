import { useEffect, useState } from "react";
import { APP_NAME, APP_VERSION } from "../lib/app-info.js";
import { DetailPage } from "./DetailPage.js";
import { SearchPage } from "./SearchPage.js";
import { readRoute, searchHash, type Route } from "./routing.js";

export function App() {
  const [route, setRoute] = useState<Route>(() => readRoute());

  useEffect(() => {
    function onHashChange() {
      setRoute(readRoute());
    }
    window.addEventListener("hashchange", onHashChange);
    if (!window.location.hash) {
      window.location.replace(searchHash());
    }
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  return (
    <div className="app">
      <header>
        <h1>
          <a href={searchHash()}>{APP_NAME}</a>
        </h1>
        <p className="tagline">
          Read-only OSINT findings explorer (v{APP_VERSION})
        </p>
      </header>
      <main>
        {route.name === "search" ? (
          <SearchPage />
        ) : (
          <DetailPage id={route.id} />
        )}
      </main>
    </div>
  );
}
