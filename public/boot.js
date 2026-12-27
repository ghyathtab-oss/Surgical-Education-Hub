// Paint the user's preferred background while the catalogue is loading.
try {
  const root = document.documentElement;
  root.classList.toggle("dim-start", localStorage.dark === "1");
  root.classList.toggle("still", localStorage.hubMotion === "off");
  root.classList.toggle(
    "direct-open",
    !!location.hash && location.hash !== "#/home",
  );
} catch {}
