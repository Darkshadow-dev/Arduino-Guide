/* FILE MAP: resolve shared header/footer fragments from the project root for every section. */
const guideSiteRoot = new URL(document.querySelector('meta[name="guide-root"]')?.content || "./", window.location.href);
const guideComponentRoot = new URL("Guide/Assets/", guideSiteRoot);

async function loadComponent(id, file) {
  const element = document.getElementById(id);
  if (!element) return;
  try {
    const response = await fetch(new URL(file, guideComponentRoot));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const template = document.createElement("template");
    template.innerHTML = await response.text();
    template.content.querySelectorAll("[href], [src]").forEach(node => {
      for (const attribute of ["href", "src"]) {
        const value = node.getAttribute(attribute);
        if (!value || value.startsWith("#") || /^(?:[a-z]+:|\/\/)/i.test(value)) continue;
        node.setAttribute(attribute, new URL(value, guideSiteRoot).href);
      }
    });
    element.replaceChildren(template.content);
  } catch (error) {
    console.error(`[Components] Could not load ${file}.`, error);
  }
}

loadComponent("header", "components/header.html");
loadComponent("footer", "components/footer.html");
/* END FILE: root shared component loader */
