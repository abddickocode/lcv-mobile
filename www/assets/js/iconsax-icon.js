/*=====================
    Iconsax Js
    Liste des noms : https://iconsax.gitlab.io/i/view/
==========================*/
// Charge le SVG de chaque élément <i class="iconsax" icon-name="..."> (ou data-icon="...").
// - fonctionne aussi pour les éléments ajoutés plus tard par JavaScript (cartes, listes, modales...)
// - chaque icône n'est téléchargée qu'une seule fois (cache en mémoire)
// - un nom inconnu laisse l'élément vide et écrit un avertissement dans la console
(function () {
    var BASE_URL = "https://glenthemes.github.io/iconsax/icons/";
    var cache = {};

    // La feuille https://iconsax.gitlab.io/i/icons.css (version police) ajoute un glyphe en ::before
    // sur tout .iconsax[icon-name="..."] : sans ce garde-fou l'icône apparaît en double (glyphe + SVG).
    // Le glyphe n'est masqué qu'une fois le SVG en place, il reste donc un secours si le SVG ne charge pas.
    var guard = document.createElement("style");
    // Par defaut l'icone suit la font-size et la color de son element <i>, comme le faisait la police d'icones. Le theme ne les definit que dans certains
    // contextes (menu, en-tete...). Sans defaut, une icone placee ailleurs (cartes d'annonces, listes)
    // a une largeur nulle et aucun trait, donc elle est invisible. Definies sur :root, elles sont
    // surchargees par toute regle plus proche du theme.
    guard.textContent = ":root{--iconsax-Size:1em;--iconsax-Color:currentColor}" +
        ".iconsax[data-iconsax-svg]::before,.iconsax[data-iconsax-svg]::after{content:none !important;display:none !important}";
    (document.head || document.documentElement).appendChild(guard);

    function loadSvg(name) {
        if (!cache[name]) {
            cache[name] = fetch(BASE_URL + name + ".svg")
                .then(function (r) { return r.ok ? r.text() : null; })
                .then(function (t) { return t && /^\s*<svg[\s>]/i.test(t) ? t : null; })
                .catch(function () { return null; });
        }
        return cache[name];
    }

    function initOne(el) {
        var raw = el.getAttribute("icon-name") || el.getAttribute("data-icon");
        if (!raw) return;
        var name = raw.toLowerCase().trim();
        if (!name || el.getAttribute("data-iconsax-ready") === name) return;
        el.setAttribute("data-iconsax-ready", name);

        loadSvg(name).then(function (svg) {
            if (svg === null) {
                void ("Icône iconsax introuvable :", name);
                el.removeAttribute("data-iconsax-svg");
                el.innerHTML = "";
                return;
            }
            // L'attribut a pu changer pendant le chargement
            if (el.getAttribute("data-iconsax-ready") === name) {
                el.innerHTML = svg;
                el.setAttribute("data-iconsax-svg", "1");
            }
        });
    }

    function init_iconsax(root) {
        (root || document).querySelectorAll(".iconsax").forEach(initOne);
    }
    window.init_iconsax = init_iconsax;

    function start() {
        init_iconsax(document);

        if (typeof MutationObserver === "undefined") return;
        var pending = false;
        var observer = new MutationObserver(function () {
            if (pending) return;
            pending = true;
            requestAnimationFrame(function () {
                pending = false;
                init_iconsax(document);
            });
        });
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["icon-name", "data-icon"]
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }
})();
