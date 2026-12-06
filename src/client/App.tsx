import { useEffect, useState } from "react";
import { APP_NAME, APP_VERSION } from "../lib/app-info.js";
import { DetailPage } from "./DetailPage.js";
import { SearchPage } from "./SearchPage.js";
import { readRoute, searchHash, type Route } from "./routing.js";

function hashForSearchRoute(route: Extract<Route, { name: "search" }>): string {
  return searchHash({
    q: route.q,
    type: route.type,
    offset: route.offset,
  });
}

export function App() {
  const [route, setRoute] = useState<Route>(() => readRoute());
  const [lastSearchHash, setLastSearchHash] = useState(() => {
    const initial = readRoute();
    return initial.name === "search" ? hashForSearchRoute(initial) : "#/";
  });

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

  useEffect(() => {
    if (route.name === "search") {
      setLastSearchHash(hashForSearchRoute(route));
    }
  }, [route]);

  return (
    <div className="app">
      <header>
        <h1>
          <a href={lastSearchHash}>{APP_NAME}</a>
        </h1>
        <p className="tagline">
          Read-only OSINT findings explorer (v{APP_VERSION})
        </p>
      </header>
      <main>
        {route.name === "search" ? (
          <SearchPage q={route.q} type={route.type} offset={route.offset} />
        ) : (
          <DetailPage id={route.id} backHref={lastSearchHash} />
        )}
      </main>
    </div>
  );
}
