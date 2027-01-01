/* movement: the rifle sketch, the name, the pencil lines, the drawings on the about page, and the hover that slides between cards.
   everything here is decoration. with reduced motion, or in classic, the page is simply already there. */
(function () {
    "use strict";
    const root = document.documentElement, NS = "http://www.w3.org/2000/svg";
    const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || root.classList.contains("user-reduced-motion") || root.dataset.version === "classic";
    const firstLook = root.classList.contains("dd-intro");   // set in the head, once per visit

    // ---- rough pencil lines ---- same seed every time, so a drawing doesn't change between visits
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, off = (n) => (rnd() - .5) * 2 * n, f1 = (n) => n.toFixed(1);
    const smooth = (p) => { let d = `M${f1(p[0][0])} ${f1(p[0][1])}`; for (let i = 1; i < p.length - 1; i++) d += `Q${f1(p[i][0])} ${f1(p[i][1])} ${f1((p[i][0] + p[i + 1][0]) / 2)} ${f1((p[i][1] + p[i + 1][1]) / 2)}`; const l = p[p.length - 1]; return d + `L${f1(l[0])} ${f1(l[1])}`; };
    const line = (a, b, w = 1.6) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), o = Math.min(w, L / 22 + .4), e = Math.min(4, L / 30); const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
        return smooth([[a[0] - ux * e * rnd() + off(o), a[1] - uy * e * rnd() + off(o)], [a[0] + (b[0] - a[0]) * .35 + off(o * 1.3), a[1] + (b[1] - a[1]) * .35 + off(o * 1.3)], [a[0] + (b[0] - a[0]) * .7 + off(o * 1.3), a[1] + (b[1] - a[1]) * .7 + off(o * 1.3)], [b[0] + ux * e * rnd() + off(o), b[1] + uy * e * rnd() + off(o)]]); };
    const ring = (x, y, rx, ry = rx) => { const s = rnd() * 6, p = []; for (let i = 0; i <= 15; i++) { const a = s + i / 13.4 * Math.PI * 2, k = 1 + off(.022); p.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); } return smooth(p); };
    const curve = (...p) => smooth(p.map(([x, y]) => [x + off(1.1), y + off(1.1)]));
    const sides = (p, open) => p.slice(open ? 1 : 0).map((q, i) => open ? line(p[i], q) : line(q, p[(i + 1) % p.length]));

    const WANDER = [[234, 82], [240, 44], [268, 26], [294, 46], [274, 70], [254, 96], [284, 112], [308, 88]];
    const DRAW = {
        // a distance sensor wired into a breadboard
        sensor: () => { const out = [...sides([[96, 34], [384, 34], [384, 138], [96, 138]]), ring(166, 86, 39), ring(314, 86, 39), ...[166, 314].flatMap((x) => [ring(x, 86, 26), ring(x, 86, 8)]).map((d) => [d, "", "eyes"]), ...sides([[222, 46], [258, 46], [258, 61], [222, 61]]), ring(108, 46, 4), ring(372, 126, 4)];
            [213, 231, 249, 267].forEach((x) => out.push(line([x, 138], [x, 164]))); out.push(...sides([[40, 252], [440, 252], [440, 344], [40, 344]]), line([40, 298], [440, 298], 1));
            out.push(curve([213, 164], [211, 206], [150, 200], [108, 216], [100, 272]), curve([231, 164], [232, 214], [196, 218], [186, 238], [184, 284]), curve([249, 164], [250, 206], [292, 212], [306, 232], [308, 272]), curve([267, 164], [272, 194], [340, 196], [378, 214], [388, 316]));
            for (let r = 0; r < 4; r++) for (let k = 0; k < 14; k++) out.push(line([62 + k * 27.4, [268, 282, 314, 328][r]], [65 + k * 27.4, [268, 282, 314, 328][r]], .4)); return out; },
        // the bridge one
        bridge: () => { const top = [70, 138, 206, 274, 342, 410], low = [104, 172, 240, 308, 376], out = [line([8, 160], [472, 160]), line([8, 167], [70, 167]), line([410, 167], [472, 167]), line([70, 160], [66, 338]), line([410, 160], [414, 338]), line([70, 167], [410, 167])];
            const beam = (a, b) => out.push([line(a, b), "beam", "truss", (a[0] + b[0]) / 2]); low.forEach((x, i) => { beam([top[i], 167], [x, 228]); beam([x, 228], [top[i + 1], 167]); if (i) beam([low[i - 1], 228], [x, 228]); }); beam([68, 262], [104, 228]); beam([412, 262], [376, 228]);
            const car = [...sides([[196, 146], [196, 126], [219, 124], [230, 106], [264, 106], [278, 125], [292, 128], [292, 146]], true), line([196, 146], [292, 146]), line([248, 107], [248, 125]), line([226, 125], [274, 125])], wheel = (x) => [ring(x, 148, 11), line([x - 6, 148], [x + 6, 148], .3), line([x, 142], [x, 154], .3)];
            out.push(...car.map((d) => [d, "", "car"]), ...[217, 271].flatMap((x) => wheel(x).map((d) => [d, "", "car", "wheel" + x]))); for (let i = 0; i < 6; i++) out.push(line([12 + i * 9, 196 + i * 21], [32 + i * 5, 182 + i * 21]), line([446 + i * 4, 200 + i * 20], [466, 186 + i * 20])); return out; },
        // going down
        mine: () => { const out = [curve([4, 214], [20, 176], [44, 150], [52, 112], [84, 88], [98, 56], [140, 42], [176, 24], [232, 26], [274, 15], [322, 28], [366, 36], [392, 66], [424, 88], [434, 126], [458, 152], [466, 190], [477, 212])];
            [[150, 356, 78, 258, 11], [196, 306, 113, 206, 7], [223, 279, 137, 178, 4]].forEach(([l, r, t, b, w]) => out.push(line([l, b], [l + w * .8, t]), line([l + w, b], [l + w * 1.7, t]), line([r, b], [r - w * .8, t]), line([r - w, b], [r - w * 1.7, t]), ...sides([[l - w * .4, t - w], [r + w * .4, t - w], [r + w * .4, t], [l - w * .4, t]])));
            for (let i = 0; i < 7; i++) out.push(line([234 + i * 5, 142], [231 + i * 6, 176], 1));
            const rail = (t) => [[182 + 57 * t, 272 - 96 * t], [320 - 57 * t, 272 - 96 * t]]; out.push(line(rail(0)[0], rail(1)[0]), line(rail(0)[1], rail(1)[1])); [.04, .24, .42, .57, .7, .81, .9].forEach((t) => { const [a, b] = rail(t), o = 11 * (1 - t); out.push(line([a[0] - o, a[1]], [b[0] + o, b[1]])); });
            const crystal = (x, y, h, w, k) => { const tx = x + h * k, ty = y - h; out.push(...sides([[x - w, y], [tx - w, ty + w * 1.3], [tx, ty], [tx + w, ty + w * 1.2], [x + w, y]], true), line([x + w * .15, y], [tx + w * .1, ty + w * 1.5]), line([tx - w, ty + w * 1.3], [tx + w * .1, ty + w * 1.5]), line([tx + w * .1, ty + w * 1.5], [tx + w, ty + w * 1.2])); };
            crystal(72, 262, 66, 10, .12); crystal(47, 264, 42, 8, -.38); crystal(100, 264, 38, 8, .5); crystal(24, 266, 22, 5, -.3); crystal(446, 178, 24, 5, -.45); crystal(82, 122, 20, 4, .4);
            out.push(line([250, 78], [250, 88]), ...sides([[243, 90], [257, 90], [260, 108], [240, 108]]), line([250, 95], [250, 103], .5), line([384, 264], [428, 168]), line([390, 267], [434, 171]), curve([388, 166], [410, 152], [434, 156], [456, 176], [464, 200]), curve([391, 172], [412, 163], [430, 167], [448, 184], [463, 200]), line([20, 272], [174, 272]), line([330, 272], [468, 272]));
            [[120, 118], [126, 140], [118, 164], [384, 112], [378, 136], [116, 70], [360, 62], [206, 42], [296, 40]].forEach(([x, y]) => out.push(line([x, y], [x + 13, y - 8], .8), line([x + 5, y + 5], [x + 14, y - 1], .8))); return out; },
        // the bridge that isn't finished, for pages that aren't there
        gap: () => { const out = [line([4, 118], [184, 116]), line([4, 126], [176, 125]), curve([184, 116], [178, 119], [188, 121], [174, 124], [176, 125]), line([300, 117], [476, 118]), line([306, 125], [476, 126]), curve([300, 117], [308, 119], [297, 122], [309, 124], [306, 125]), line([66, 126], [62, 262]), line([414, 126], [418, 262])];
            out.push(line([66, 126], [98, 176]), line([98, 176], [130, 126]), line([130, 126], [156, 168]), line([98, 176], [146, 179]), line([64, 206], [98, 176]), line([414, 126], [382, 176]), line([382, 176], [350, 126]), line([350, 126], [330, 158]), line([382, 176], [342, 179]), line([416, 206], [382, 176]));
            out.push(...sides([[206, 176], [240, 194], [237, 200], [203, 182]]), ...sides([[262, 214], [292, 203], [294, 209], [264, 220]]), ...sides([[214, 236], [226, 258], [220, 261], [208, 239]]), line([222, 152], [226, 164], .6), line([252, 176], [254, 190], .6), line([282, 180], [283, 192], .6));
            out.push(...sides([[84, 110], [84, 90], [107, 88], [118, 70], [150, 70], [163, 89], [177, 92], [177, 110]], true), line([84, 110], [177, 110]), ring(104, 111, 10), ring(157, 111, 10), line([135, 71], [135, 89]), line([113, 89], [159, 89]));
            for (let i = 0; i < 5; i++) out.push(line([10 + i * 9, 152 + i * 21], [30 + i * 5, 139 + i * 21], 1), line([444 + i * 4, 154 + i * 20], [464, 141 + i * 20], 1)); return out; },
        // a paper plane with somewhere to be
        letter: () => [line([404, 56], [92, 132]), line([92, 132], [202, 186]), line([202, 186], [404, 56]), line([202, 186], [216, 270]), line([216, 270], [252, 210]), line([252, 210], [404, 56]), line([252, 210], [332, 250]), line([332, 250], [404, 56]), line([216, 270], [204, 196], 1), line([120, 137], [196, 172], .8), line([276, 212], [326, 236], .8), line([344, 214], [330, 234], .8), line([352, 190], [326, 228], .8),
            curve([10, 262], [46, 280], [92, 276], [116, 250], [106, 222], [76, 224], [74, 252], [104, 270], [146, 262], [176, 238])],
        // the app: map, pin, joystick
        phone: () => { const out = [curve([176, 14], [240, 12], [306, 14], [322, 18], [326, 34], [327, 190], [326, 334], [322, 348], [306, 352], [240, 353], [174, 352], [158, 348], [154, 334], [153, 190], [154, 34], [158, 18], [176, 14]), ...sides([[166, 42], [314, 42], [314, 322], [166, 322]]), line([222, 27], [258, 27], .5), ring(240, 337, 6)];
            out.push(curve([166, 96], [204, 104], [232, 82], [270, 92], [314, 70]), curve([166, 108], [204, 116], [234, 94], [270, 104], [314, 82]), curve([214, 104], [208, 146], [222, 190], [212, 236]), curve([226, 100], [220, 146], [234, 190], [226, 234]), curve([222, 178], [260, 172], [288, 182], [314, 176]), curve([224, 188], [260, 183], [288, 192], [314, 187]));
            out.push(...sides([[176, 128], [200, 132], [198, 162], [178, 160]]), ...sides([[240, 118], [264, 114], [268, 136], [244, 140]]), ...sides([[284, 112], [304, 108], [304, 150], [286, 152]]), ...sides([[176, 58], [206, 58], [204, 84], [178, 80]]), ...sides([[250, 56], [300, 54], [298, 62], [252, 72]]));
            out.push(ring(262, 158, 13), ring(262, 158, 5), line([251, 165], [262, 192]), line([273, 165], [262, 192]), ring(240, 272, 36), ring(251, 262, 14), line([184, 262], [184, 282], .6), line([174, 272], [194, 272], .6), line([288, 262], [304, 262], .6), line([288, 272], [304, 272], .6), line([288, 282], [298, 282], .6)); return out; },
        // shut
        lock: () => { const out = [...sides([[150, 128], [330, 128], [334, 278], [146, 278]]), line([150, 140], [330, 140], 1), [curve([184, 128], [182, 84], [196, 50], [240, 38], [284, 50], [298, 84], [296, 128]), "shackle"], [curve([204, 128], [203, 90], [212, 68], [240, 60], [268, 68], [277, 90], [276, 128]), "shackle"], ring(240, 192, 15), curve([232, 204], [229, 226], [225, 242]), curve([248, 204], [251, 226], [255, 242]), line([225, 242], [255, 242])];
            for (let i = 0; i < 7; i++) out.push(line([296 + i * 3.4, 268 - i * 16], [324, 256 - i * 16], .8)); for (let i = 0; i < 4; i++) out.push(line([160, 262 - i * 11], [178 - i * 3, 268 - i * 11], .8));
            out.push(ring(56, 214, 24), ring(56, 214, 11), line([78, 206], [128, 188]), line([81, 214], [130, 196]), line([128, 188], [130, 196]), line([108, 204], [112, 216]), line([112, 216], [120, 213]), line([120, 200], [120, 213])); return out; },
        // which way
        signs: () => { const board = (l, r, t, way) => way > 0 ? sides([[l, t], [r - 26, t - 3], [r, t + 22], [r - 26, t + 48], [l, t + 47]]) : sides([[r, t], [l + 26, t - 3], [l, t + 22], [l + 26, t + 48], [r, t + 47]]), post = (a, b) => [line([232, a], [231, b], .8), line([250, a], [251, b], .8)];
            return [curve([230, 14], [241, 8], [252, 14]), ...post(14, 39), ...board(104, 366, 42, 1), ...post(90, 115), ...board(116, 388, 118, -1), ...post(166, 191), ...board(128, 350, 194, 1), ...post(242, 346), curve([120, 346], [176, 341], [232, 346], [300, 342], [372, 347]),
                line([176, 344], [170, 326], .6), line([182, 344], [184, 322], .6), line([190, 344], [198, 328], .6), line([292, 343], [286, 326], .6), line([298, 343], [300, 322], .6), line([306, 343], [314, 329], .6), line([232, 280], [250, 268], .8), line([232, 300], [250, 288], .8), line([232, 320], [250, 308], .8)]; },
        // zerocoord, one for each way it can move you
        "m-lock": () => [curve([6, 40], [70, 47], [130, 34], [200, 43], [314, 30]), curve([6, 51], [70, 58], [130, 45], [200, 54], [314, 41]), curve([92, 4], [88, 60], [97, 126]), curve([104, 4], [100, 60], [109, 126]), ...sides([[26, 70], [66, 73], [64, 104], [28, 101]]), ...sides([[126, 72], [158, 68], [162, 98], [130, 102]]), ...sides([[122, 8], [160, 6], [162, 24], [124, 27]]), ...sides([[252, 62], [296, 58], [299, 92], [254, 95]]), line([193, 61], [208, 92]), line([223, 61], [208, 92]), ring(208, 52, 17), ring(208, 52, 6), ring(208, 95, 15, 4.5)],
        "m-stick": () => [ring(64, 66, 44), line([64, 10], [64, 16], .4), line([64, 116], [64, 122], .4), line([8, 66], [14, 66], .4), line([114, 66], [120, 66], .4), curve([138, 24], [190, 18], [250, 28], [312, 16]), curve([138, 33], [190, 27], [250, 37], [312, 25]), curve([138, 118], [200, 110], [262, 122], [312, 112])],
        "m-route": () => [line([16, 104], [40, 44]), line([40, 44], [72, 86]), line([72, 86], [98, 30]), ring(16, 104, 5), ring(40, 44, 5), ring(72, 86, 5), ring(98, 30, 5), ring(166, 66, 36), line([161, 66], [171, 66], .3), line([166, 61], [166, 71], .3), curve(...WANDER)],
        "m-drift": () => { const out = [ring(92, 66, 46), line([84, 66], [100, 66], .4), line([92, 58], [92, 74], .4)]; [16, 32, 50, 70, 92].forEach((h, k) => { const x = 186 + k * 25; out.push(...sides([[x, 112], [x, 112 - h], [x + 14, 112 - h], [x + 14, 112]], true)); }); out.push(line([178, 112], [312, 112])); return out; },
        // climbing out
        plane: () => { const on = (layer, ...d) => d.map((x) => [x, "", layer]);
            return [line([-20, 262], [500, 253]), line([-20, 346], [500, 341]), ...Array.from({ length: 8 }, (_, i) => line([4 + i * 62, 303 - i * .7], [34 + i * 62, 302.6 - i * .7], .6)),
                ...on("shade", ...Array.from({ length: 11 }, (_, i) => line([112 + i * 21, 301], [126 + i * 21, 289], .8))), ...on("cloud", curve([300, 90], [318, 76], [340, 80], [350, 70], [374, 72], [384, 86], [404, 88]), line([296, 91], [408, 89])),
                ...on("plane", curve([62, 214], [96, 199], [180, 190], [300, 180], [372, 176], [412, 183], [436, 199], [418, 214], [366, 224], [250, 232], [130, 234], [84, 226], [60, 214]), ...sides([[84, 203], [52, 134], [82, 131], [136, 194]], true), ...sides([[86, 214], [34, 238], [54, 241], [118, 222]], true), ...sides([[212, 215], [132, 312], [166, 312], [292, 211]], true), line([212, 215], [292, 211]),
                    ...sides([[196, 256], [234, 252], [239, 268], [200, 273], [196, 256]], true), curve([392, 180], [398, 190], [420, 192]), line([402, 180], [404, 191]), ...Array.from({ length: 13 }, (_, i) => line([150 + i * 17, 203 - i * 1.1], [150.6 + i * 17, 209 - i * 1.1], .5))),
                ...[line([-34, 232], [14, 227]), line([-46, 250], [22, 242]), line([-20, 268], [40, 260])].map((d) => [d, "", "plane", "wind"])]; }
    };
    const SHEET = { mine: "0 0 480 280", gap: "0 0 480 270", letter: "0 44 416 246", phone: "146 4 188 356", lock: "24 28 316 260", signs: "98 2 296 352", "m-lock": "0 0 320 130", "m-stick": "0 0 320 130", "m-route": "0 0 320 130", "m-drift": "0 0 320 130" };   // the part of the paper that's used
    // the solid parts, so the rifle and the stars don't show through things that are in front of them
    const SOLID = {
        sensor: ["M96 34H384V138H96Z", "M40 252H440V344H40Z"],
        plane: ["M62 214Q96 199 180 190L300 180Q372 175 412 183Q434 190 436 199Q430 210 418 214L366 224L250 232L130 234L84 226Z", "M84 203L52 134L82 131L136 194Z", "M86 214L34 238L54 241L118 222Z", "M212 215L132 312H166L292 211Z", "M196 256L234 252L239 268L200 273Z"].map((d) => [d, "", "plane"]), phone: ["M176 14H306Q326 16 326 34V334Q326 352 306 352H174Q154 350 154 334V34Q154 16 176 14Z"], letter: ["M404 56L92 132L202 186L216 270L252 210L332 250Z"],
        lock: ["M150 128H330L334 278H146Z", ["M184 128L182 84Q190 38 240 38Q292 40 298 84L296 128H276L277 90Q270 60 240 60Q206 62 203 90L204 128Z", "shackle"], "M56 190A24 24 0 1 1 55.9 190ZM78 206L128 188L130 196L81 214Z"],
        signs: ["M231 14H251V346H231Z", "M104 42L340 39L366 64L340 90L104 89Z", "M388 118L142 115L116 140L142 166L388 165Z", "M128 194L324 191L350 216L324 242L128 241Z"], "m-lock": ["M193 61L208 92L223 61A17 17 0 1 0 193 61Z"], gap: ["M84 110V90L107 88L118 70H150L163 89L177 92V110Z", "M4 118H184V126H4Z", "M300 117H476V126H306Z"]
    };
    const el = (name, attrs, ...kids) => { const n = document.createElementNS(NS, name); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); n.append(...kids); return n; };

    // words on the signs. they're links too, the same ones as in the list under it
    const WORDS = { signs: [["github", 229, 64, -.9, "https://github.com/DoniDonka"], ["youtube", 259, 140, .7, "https://www.youtube.com/@schoolinformer177"], ["roblox", 233, 216, -.6, "https://www.roblox.com/users/213240910/profile"]] };

    // the moving parts. each one does what that mode does in the app
    const every = (name, values, dur, more) => el("animate", { attributeName: name, values, dur, repeatCount: "indefinite", ...more }), along = (path, dur, more) => el("animateMotion", { path, dur, repeatCount: "indefinite", ...more });
    const you = (...kids) => el("circle", { class: "you", r: 6 }, ...kids), ENDS = { keyTimes: "0;.05;.92;1" };
    const LIVE = {
        "m-lock": () => [el("ellipse", { class: "ping", cx: 208, cy: 95 }, every("rx", "15;50", "3s"), every("ry", "4.5;15", "3s"), every("opacity", ".9;0", "3s"))],
        "m-stick": () => { const path = "M152 96L203 60Q208 56 213 60L256 95Q262 100 265 93L288 48", t = "0;.1;.38;.64;.86;1", dur = "6.5s", go = { keyTimes: t, calcMode: "linear" };
            return [el("path", { class: "trail", d: path, pathLength: 1 }, every("stroke-dashoffset", "1;1;.65;.29;0;0", dur, go), every("opacity", "0;1;1;0", dur, ENDS)), you(along(path, dur, { keyPoints: "0;0;.35;.71;1;1", ...go }), every("opacity", "0;1;1;0", dur, ENDS)),
                el("g", {}, el("circle", { class: "knob", cx: 64, cy: 66, r: 17 }), el("animateTransform", { attributeName: "transform", type: "translate", dur, repeatCount: "indefinite", values: "0 0;0 0;18 -13;18 -13;16 14;16 14;9 -21;9 -21;0 0;0 0", keyTimes: "0;.08;.14;.36;.42;.62;.68;.84;.9;1" }))]; },
        "m-route": () => [you(along("M16 104L40 44L72 86L98 30", "5s", { keyPoints: "0;1;1", keyTimes: "0;.9;1", calcMode: "linear" }), every("opacity", "0;1;1;0", "5s", ENDS)), you(along("M202 66A36 36 0 1 1 130 66A36 36 0 1 1 202 66", "4.5s")), you(along(smooth(WANDER), "11s", { keyPoints: "0;1;0", keyTimes: "0;.5;1", calcMode: "linear" }))],
        "m-drift": () => [...[16, 32, 50, 70, 92].map((h, k) => el("rect", { class: "bar", x: 188 + k * 25, y: 114 - h, width: 10, height: h - 4 }, every("opacity", "0;0;.75;.75;0;0", "7s", { keyTimes: ["0", (.04 + k * .07).toFixed(2), (.09 + k * .07).toFixed(2), (.92 - k * .06).toFixed(2), (.96 - k * .06).toFixed(2), "1"].join(";") }))), you(along("M92 66L99 59L89 55L83 68L96 77L103 67L90 62L92 66", "3.8s"))]
    };
    // they only run while you can see them
    let stage = null;
    const lively = () => {
        if (stage) stage.disconnect(); const all = document.querySelectorAll("svg.is-alive"); if (!all.length || !("IntersectionObserver" in window)) return;
        const rest = calm() || root.classList.contains("dd-lite"); if (rest) { all.forEach((s) => { s.setCurrentTime(3); s.pauseAnimations(); }); return; }
        stage = new IntersectionObserver((seen) => seen.forEach((e) => { if (e.isIntersecting) e.target.unpauseAnimations(); else e.target.pauseAnimations(); })); all.forEach((s) => stage.observe(s));
    };
    window.ddLively = () => { lively(); reacting(); };

    // ---- drawings that react ---- the sensor measures how far away your mouse is. scrolling drives the car over the bridge and gets the plane off the runway
    const clamp = (n) => Math.max(0, Math.min(1, n)), ease = (n) => n * n * (3 - 2 * n), layer = (box, name) => box.querySelector(".on-" + name);
    const passed = (r, from, to) => clamp((from - (r.top + r.height / 2) / innerHeight) / (from - to));   // 0 when it comes in at the bottom, 1 when it's almost gone at the top
    const near = new Set(), held = new WeakMap(); let hand = null, turn = 0, then = 0, spotter = null, rest = 0;
    const REACT = {
        sensor: (box, r, k) => {
            const s = held.get(box), scale = r.width / 480, dx = hand ? hand.x - r.left - 240 * scale : 0, dy = hand ? hand.y - r.top - 86 * scale : 0, far = Math.hypot(dx, dy) || 1, look = Math.min(1, far / 150) * 9 * scale, wx = dx / far * look, wy = dy / far * look;
            s.x += (wx - s.x) * k; s.y += (wy - s.y) * k; layer(box, "eyes").style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0)`;
            if (!s.sonar) { s.text = el("text", { x: 92, y: 168 }, " "); s.waves = el("g", {}, ...[0, 1, 2].map((n) => el("path", { class: "wave", d: smooth([[-9 - n * 5, -n * 15], [0, -7 - n * 17.5], [9 + n * 5, -n * 15]]) }))); s.sonar = el("svg", { viewBox: "0 0 480 360", class: "layer sonar", "aria-hidden": "true" }, s.text, s.waves); box.append(s.sonar); }
            const fresh = Boolean(hand) && performance.now() - hand.t < 1500; s.sonar.classList.toggle("is-on", Boolean(hand)); s.sonar.classList.toggle("is-measuring", fresh);
            if (hand) {   // how big things really are on a screen: 96 px is an inch
                const cm = Math.round(far * 2.54 / 96) + " cm", ux = dx / far, uy = dy / far, edge = Math.min(144 / (Math.abs(ux) || .001), 52 / (Math.abs(uy) || .001)) + 14, size = Math.max(16, 15 / scale).toFixed(1) + "px"; if (s.cm !== cm) s.text.firstChild.data = s.cm = cm; if (s.size !== size) s.text.style.fontSize = s.size = size;
                s.waves.setAttribute("transform", `translate(${(240 + ux * edge).toFixed(1)} ${(86 + uy * edge).toFixed(1)}) rotate(${(Math.atan2(uy, ux) * 57.3 + 90).toFixed(1)})`);
            }
            return Math.abs(wx - s.x) + Math.abs(wy - s.y) > .05;
        },
        bridge: (box, r, k) => {
            const s = held.get(box), want = passed(r, .84, .2); s.p += (want - s.p) * k; const x = -184 + 360 * ease(s.p), turned = (x * 5.2).toFixed(0);
            s.car = s.car || layer(box, "car"); s.beams = s.beams || Array.from(box.querySelectorAll(".beam"), (b) => ({ b, x: +b.dataset.x, load: 0 })); s.car.style.transform = `translate3d(${(x / 4.8).toFixed(2)}%, 0, 0)`; [217, 271].forEach((w) => s.car.querySelector(".wheel" + w).setAttribute("transform", `rotate(${turned} ${w} 148)`));
            // the beams under the car get heavier, like stress vision in the game
            s.beams.forEach((it) => { const load = Math.round(clamp(1 - Math.abs(it.x - 244 - x) / 88) * 12) / 12; if (it.load === load) return; it.load = load; const v = Math.round(212 + 43 * load); it.b.style.stroke = load ? `rgb(${v},${v},${v})` : ""; it.b.style.strokeWidth = load ? (1.7 + 1.9 * load).toFixed(2) : ""; });
            return Math.abs(want - s.p) > .0006;
        },
        plane: (box, r, k) => {
            const s = held.get(box), want = passed(r, .86, .22); s.p += (want - s.p) * k; const roll = clamp(s.p / .42), up = ease(clamp((s.p - .3) / .7)), x = -12 + 11 * roll + 12 * up;
            layer(box, "plane").style.transform = `translate3d(${x.toFixed(2)}%, ${(6 - 29 * up).toFixed(2)}%, 0) rotate(${(2.4 - 11 * up).toFixed(2)}deg)`; layer(box, "plane").querySelector(".wind").style.opacity = clamp(roll * .5 + up).toFixed(2); layer(box, "shade").style.transform = `translate3d(${x.toFixed(2)}%, 0, 0) scale(${(1 - .4 * up).toFixed(3)}, 1)`; layer(box, "shade").style.opacity = (1 - up).toFixed(2); layer(box, "cloud").style.transform = `translate3d(${(12 - 34 * s.p).toFixed(2)}%, ${(5 * up).toFixed(2)}%, 0)`;
            return Math.abs(want - s.p) > .0006;
        }
    };
    const tick = (now) => { const k = 1 - Math.pow(.002, Math.min(.05, Math.max(0, now - then) / 1000)); then = now; let more = false; near.forEach((b) => { if (REACT[b.dataset.draw](b, b.getBoundingClientRect(), k)) more = true; }); turn = more ? requestAnimationFrame(tick) : 0; };
    const wake = () => { if (!turn && near.size) { then = performance.now(); turn = requestAnimationFrame(tick); } };
    const spot = (x, y) => { hand = { x, y, t: performance.now() }; clearTimeout(rest); rest = setTimeout(wake, 1600); wake(); }, gone = () => { hand = null; wake(); };
    window.addEventListener("scroll", wake, { passive: true }); window.addEventListener("resize", wake, { passive: true });
    window.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") spot(e.clientX, e.clientY); }, { passive: true }); root.addEventListener("mouseleave", gone);
    ["touchstart", "touchmove"].forEach((n) => window.addEventListener(n, (e) => spot(e.touches[0].clientX, e.touches[0].clientY), { passive: true })); ["touchend", "touchcancel"].forEach((n) => window.addEventListener(n, () => { clearTimeout(rest); rest = setTimeout(gone, 1400); }, { passive: true }));
    function reacting() {
        if (spotter) spotter.disconnect(); cancelAnimationFrame(turn); turn = 0; near.clear(); const all = Array.from(document.querySelectorAll("[data-draw]")).filter((b) => REACT[b.dataset.draw] && b.querySelector(".layer ~ .layer")); if (!all.length) return;
        if (calm() || root.classList.contains("dd-lite") || !("IntersectionObserver" in window)) { all.forEach((b) => { b.classList.remove("is-near"); b.querySelectorAll(".sonar").forEach((n) => n.remove()); held.delete(b); b.querySelectorAll(".wheel217, .wheel271").forEach((n) => n.removeAttribute("transform")); b.querySelectorAll(".layer, .beam, .wind").forEach((n) => { ["transform", "opacity", "stroke", "stroke-width"].forEach((p) => n.style.removeProperty(p)); }); }); return; }   // back to how they're drawn
        all.forEach((b) => { if (!held.has(b)) held.set(b, { x: 0, y: 0, p: 0 }); REACT[b.dataset.draw](b, b.getBoundingClientRect(), 1); });
        spotter = new IntersectionObserver((seen) => { seen.forEach((e) => { near[e.isIntersecting ? "add" : "delete"](e.target); e.target.classList.toggle("is-near", e.isIntersecting); }); wake(); }, { rootMargin: "8% 0px" }); all.forEach((b) => spotter.observe(b));
    }

    function drawings() {
        document.querySelectorAll("[data-draw]").forEach((box, n) => {
            const kind = box.dataset.draw; if (box.firstChild || !DRAW[kind]) return; seed = 7 + n * 31; const view = SHEET[kind] || "0 0 480 360", layers = new Map(), paths = [];
            const on = (name) => { if (!layers.has(name)) layers.set(name, el("svg", { viewBox: view, "aria-hidden": "true", class: "layer" + (name ? " on-" + name : "") })); return layers.get(name); }, base = on("");
            const add = (entry, cls) => { const [d, more, layer = "", x] = Array.isArray(entry) ? entry : [entry], p = el("path", { d }), c = [cls, more].filter(Boolean).join(" "); if (c) p.setAttribute("class", c); let home = on(layer);
                if (typeof x === "number") p.dataset.x = x; else if (x) { let g = home.querySelector("." + x); if (!g) { g = el("g", { class: x }); home.append(g); } home = g; } home.append(p); return p; };
            const passes = LIVE[kind] ? 1 : 2;   // the small ones look the same without the second line
            (SOLID[kind] || []).forEach((d) => add(d, "paper"));
            for (let pass = 0; pass < passes; pass++) DRAW[kind]().forEach((d, i) => { const p = add(d, pass ? "again" : ""); p.setAttribute("pathLength", "1"); p.style.setProperty("--i", i); paths.push(p); });
            layers.forEach((s) => s.style.setProperty("--step", Math.min(70, 1500 / (paths.length / passes)) + "ms"));
            (WORDS[kind] || []).forEach(([word, x, y, turn, href]) => { const t = el("text", { x, y, transform: `rotate(${turn} ${x} ${y})`, "dominant-baseline": "central" }); t.textContent = word; base.append(el("a", { href, target: "_blank", rel: "noopener noreferrer", tabindex: "-1" }, t)); });
            box.append(...layers.values());
            // the moving parts sit in their own picture on top. that way a moving dot never makes the lines under it get painted again
            if (LIVE[kind]) box.append(el("svg", { viewBox: SHEET[kind], class: "is-alive", "aria-hidden": "true" }, el("g", { class: "live" }, ...LIVE[kind]())));
        });
        lively();
    }

    // the little circles next to the dates on the about page
    function marks() {
        document.querySelectorAll(".so-far-mark").forEach((i, n) => { if (i.firstChild) return; seed = 11 + n * 17; const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "0 0 20 20"); for (let k = 0; k < 2; k++) { const p = document.createElementNS(NS, "path"); p.setAttribute("d", ring(10, 10, 7.4 - k * .5)); p.setAttribute("pathLength", "1"); if (k) p.setAttribute("class", "again"); svg.append(p); } i.append(svg); });
    }

    // ---- saying hi ---- the line changes to the language you're on
    function hello() {
        const line = document.getElementById("hello"), langs = document.getElementById("langs"); if (!line || !langs || langs.dataset.fx) return; langs.dataset.fx = "1";
        const say = (b) => {
            if (!b || b.getAttribute("aria-pressed") === "true") return; langs.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
            line.querySelectorAll(".is-old").forEach((n) => n.remove()); const was = line.lastElementChild, now = document.createElement("span"); now.lang = b.lang; now.textContent = b.dataset.say; line.append(now);
            if (calm() || !now.animate) { was.remove(); return; } was.className = "is-old"; was.setAttribute("aria-hidden", "true"); const gone = () => was.remove();
            was.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(-60%)", opacity: 0 }], { duration: 220, easing: "ease-in", fill: "forwards" }).finished.then(gone, gone);
            now.animate([{ transform: "translateY(75%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 480, delay: 80, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
        };
        langs.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") say(e.target.closest("button")); });
        ["click", "focusin"].forEach((k) => langs.addEventListener(k, (e) => say(e.target.closest("button"))));
    }

    // ---- cards slide to where they end up instead of jumping ---- used by the filters and the sort button
    window.ddFlip = (cards, change) => {
        if (calm() || !cards.length || !cards[0].animate) { change(); return; }
        const from = new Map(cards.filter((c) => !c.hidden).map((c) => [c, c.getBoundingClientRect()])); change();
        cards.filter((c) => !c.hidden).forEach((c) => { const a = from.get(c), b = c.getBoundingClientRect(), easing = "cubic-bezier(.2,.8,.2,1)";
            if (!a) { c.animate([{ opacity: 0, transform: "scale(.95)" }, { opacity: 1, transform: "none" }], { duration: 340, easing }); return; }
            const x = a.left - b.left, y = a.top - b.top; if (x || y) c.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], { duration: 440, easing }); });
    };

    // ---- a small picture turns into a big one, and back ----
    window.ddMorph = (from, to, change) => {
        const name = (n, on) => { if (n) n.style.viewTransitionName = on ? "dd-shot" : ""; };
        if (!window.ddGlide || !from) { change(); return; }
        name(from, true); const t = window.ddGlide("shot", () => { name(from, false); change(); name(to, true); }), end = () => { name(from, false); name(to, false); };
        if (t) t.finished.then(end, end); else end();
    };

    // draws whatever is inside this one right away
    window.ddDraw = (box) => { drawings(); box.querySelectorAll("[data-draw]").forEach((n) => { if (!calm()) n.classList.add("will-move"); void n.getBoundingClientRect(); n.classList.add("is-here"); }); };

    // ---- things that start when you reach them ----
    let watcher = null;
    function watch() {
        const list = document.querySelectorAll(".section-heading, .gallery-heading, [data-draw], .story-text, .now-list, .quick-directory, #latest-list, .so-far li");
        if (watcher) watcher.disconnect(); if (calm() || !("IntersectionObserver" in window)) { list.forEach((n) => n.classList.add("is-here")); return; }
        watcher = new IntersectionObserver((seen) => { let k = 0; seen.forEach((e) => { if (e.isIntersecting) { e.target.style.setProperty("--k", k++); e.target.classList.add("is-here"); watcher.unobserve(e.target); } }); }, { rootMargin: "0px 0px -14% 0px", threshold: .05 });
        list.forEach((n) => { if (!n.classList.contains("is-here")) { n.classList.add("will-move"); watcher.observe(n); } });
    }
    // words brighten as you scroll past them. browsers without scroll timelines just show the text
    function words() {
        document.querySelectorAll(".story-text p").forEach((p) => { if (p.dataset.split) return; p.dataset.split = "1"; const all = p.textContent.trim().split(/\s+/); const bits = []; for (let i = 0; i < all.length; i += 2) bits.push(all.slice(i, i + 2).join(" ")); p.style.setProperty("--n", bits.length); p.textContent = ""; bits.forEach((w, i) => { const s = document.createElement("span"); s.textContent = w; s.style.setProperty("--i", i); p.append(s, " "); }); });
    }

    // ---- first look ----
    function name() {
        const h = document.querySelector(".profile h1"); if (!h || h.dataset.split || calm() || !firstLook || !root.classList.contains("dd-intro")) return; h.dataset.split = "1";
        const text = [...h.children].find((n) => getComputedStyle(n).display !== "none"); if (!text) return; const word = text.textContent; h.setAttribute("aria-label", word); text.textContent = "";
        [...word].forEach((c, i) => { const o = document.createElement("span"), s = document.createElement("span"); o.className = "dd-letter"; o.setAttribute("aria-hidden", "true"); s.textContent = c === " " ? "\u00a0" : c; s.style.setProperty("--i", i); o.append(s); text.append(o); });
        setTimeout(() => { text.textContent = word; h.removeAttribute("aria-label"); }, 2600);   // back to normal text, so it can be selected and copied
    }
    async function sketchRifle() {
        const mark = document.querySelector(".dd-mark"); if (!mark || document.querySelector(".story") || !firstLook || calm() || root.classList.contains("dd-lite")) return;
        mark.classList.add("is-waiting"); const done = () => { mark.classList.remove("is-waiting", "is-drawing"); const s = mark.querySelector("svg"); if (s) s.remove(); };
        try { const svg = new DOMParser().parseFromString(await (await fetch("assets/rifle.svg")).text(), "image/svg+xml").documentElement; if (svg.nodeName !== "svg") throw 0; svg.querySelectorAll("[filter], defs").forEach((n) => n.remove());
            [...svg.querySelectorAll("path")].forEach((p, i) => { p.setAttribute("pathLength", "1"); p.style.setProperty("--i", i); }); mark.append(document.importNode(svg, true)); mark.classList.add("is-drawing"); setTimeout(done, 3000); } catch { done(); }
    }

    // ---- the pencil line in the menu ---- a real element, so the browser can slide it from one page's link to the next
    function menuLine() { document.querySelectorAll(".main-nav .nav-ink").forEach((n) => n.remove()); const a = document.querySelector(".main-nav .nav-link.active"); if (a) { const i = document.createElement("i"); i.className = "nav-ink"; i.setAttribute("aria-hidden", "true"); a.append(i); } }

    // ---- one hover plate per grid ---- it slides to the card you're on
    const GRIDS = ".link-grid, .project-grid, .gh-grid, .project-filter-grid, .page-grid"; let lit = null;
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) document.addEventListener("pointerover", (e) => {
        const grid = e.target.closest && e.target.closest(GRIDS); if (lit && lit !== grid) { lit.style.setProperty("--po", "0"); lit = null; } if (!grid) return;
        let cell = e.target; while (cell && cell.parentElement !== grid) cell = cell.parentElement; if (!cell || !cell.matches("a")) { grid.style.setProperty("--po", "0"); lit = null; return; }
        const fresh = lit !== grid; if (fresh) grid.classList.add("no-slide"); [["--px", cell.offsetLeft], ["--py", cell.offsetTop], ["--pw", cell.offsetWidth], ["--ph", cell.offsetHeight]].forEach(([k, v]) => grid.style.setProperty(k, v + "px")); if (fresh) { void grid.offsetWidth; grid.classList.remove("no-slide"); } grid.style.setProperty("--po", "1"); lit = grid;
    });

    // ---- smooth swaps ---- used for page changes, switching version and opening the player
    window.ddGlide = (kind, change) => {
        if (!document.startViewTransition || calm() || document.hidden || root.classList.contains("dd-lite")) { change(); return null; }
        root.dataset.glide = kind; const t = document.startViewTransition(change); const end = () => { if (root.dataset.glide === kind) delete root.dataset.glide; }; t.finished.then(end, end); t.ready.catch(() => {}); return t;
    };

    // ---- right now ---- text comes from now.json so it can be changed without touching the page
    async function now() {
        const list = document.getElementById("now-list"), when = document.getElementById("now-when"); if (!list || list.dataset.fx) return; list.dataset.fx = "1";
        try { const d = await (await fetch("now.json", { cache: "no-cache" })).json(); if (!Array.isArray(d.items) || !d.items.length || !list.isConnected) return; list.textContent = "";
            d.items.forEach((it, i) => { const li = document.createElement("li"), b = document.createElement("strong"), s = document.createElement("span"); li.style.setProperty("--i", i); b.textContent = it.what || ""; s.textContent = it.note || ""; li.append(b, s); list.append(li); }); if (when && d.updated) when.textContent = "last changed " + d.updated; } catch {}
    }
    window.ddMotionInit = () => { drawings(); marks(); words(); menuLine(); now(); hello(); watch(); reacting(); };
    let looked = false; window.ddFirstLook = () => { if (looked) return; looked = true; name(); sketchRifle(); };
})();
