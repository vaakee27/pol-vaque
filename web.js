(() => {
  const arrel = document.documentElement, $ = (s, d = document) => [...d.querySelectorAll(s)]
  const quiet = arrel.classList.contains("quiet"), calma = matchMedia("(prefers-reduced-motion: reduce)")

  // Sons: tons curts fets al moment, sense fitxers. El navegador no en deixa sentir cap fins al primer clic o tecla:
  // el motor es prepara en carregar i s'engega amb el primer gest, on sigui de la pàgina.
  let mut = false, ctx; try { mut = localStorage.getItem("so") === "no" } catch {}
  const to = (de, a, dur, vol = .1, tipus = "sine", quan = 0) => {
    const t = ctx.currentTime + quan, o = ctx.createOscillator(), g = ctx.createGain()
    o.type = tipus; o.frequency.setValueAtTime(de, t); if (a !== de) o.frequency.exponentialRampToValueAtTime(a, t + dur)
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.004, dur / 5)); g.gain.exponentialRampToValueAtTime(.0001, t + dur)
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + .02)
  }
  const SONS = {
    tic: () => { const f = 1450 * (.97 + Math.random() * .06); to(f, f * .93, .022, .04) },
    fosc: () => to(784, 392, .17, .1), clar: () => to(392, 784, .17, .1),
    obre: () => { to(587, 587, .07); to(880, 880, .1, .1, "sine", .07) }, tanca: () => { to(880, 880, .07); to(587, 587, .1, .1, "sine", .07) },
    fletxa: () => to(460, 690, .06, .07, "triangle"),
  }
  let gest = false, obertA = -1e9
  const sona = () => ctx?.state === "running", botoSo = $("[data-so]")[0]
  const pintaSo = () => {
    const tancat = !mut && !sona()
    if (botoSo) { botoSo.toggleAttribute("data-mut", mut || tancat); botoSo.setAttribute("aria-label", mut || tancat ? botoSo.dataset.on : botoSo.dataset.off) }
  }
  const engega = () => {
    try {
      if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" }); ctx.onstatechange = () => { if (sona()) obertA = performance.now(); pintaSo() } }
      return sona() ? Promise.resolve() : ctx.resume()
    } catch { return Promise.reject() }
  }
  const so = (n) => {
    if (mut) return
    if (sona()) return SONS[n]()
    if (gest) { const t = performance.now(); engega().then(() => { if (performance.now() - t < 500) SONS[n]() }).catch(() => {}) }
  }
  for (const e of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) addEventListener(e, () => { gest = true; if (!mut && !sona()) engega().catch(() => {}) }, { capture: true, passive: true })
  if (!mut) engega().catch(() => {})
  pintaSo()
  botoSo?.addEventListener("click", () => {
    // si el so encara estava tancat pel navegador, el primer clic l'obre: no el treu
    if (!mut && (!sona() || performance.now() - obertA < 700)) { so("obre"); return pintaSo() }
    if (!mut) so("tanca"); mut = !mut; if (!mut) so("obre"); pintaSo(); try { localStorage.setItem("so", mut ? "no" : "si") } catch {}
  })
  let sota = null
  document.addEventListener("pointerover", (e) => {
    const el = e.pointerType === "mouse" ? e.target.closest?.(".xarxes a,.toggle>a,.toggle>button,.fila,.eina,.serveis li,.dalt,.tanca,.boto,.enllac") : null
    if (el && el !== sota) so("tic"); sota = el
  })

  // Tema clar i fosc
  const botons = $("[data-tema]").filter((b) => b.tagName === "BUTTON")
  const posaTema = (t, desa) => {
    arrel.dataset.tema = t
    botons.forEach((b) => { const s = b.dataset.tema === t; b.setAttribute("aria-checked", s); b.tabIndex = s ? 0 : -1 })
    document.querySelector("meta[name=theme-color]").content = t === "fosc" ? "#121113" : "#fdfcfa"
    if (desa) try { localStorage.setItem("tema", t) } catch {}
  }
  posaTema(arrel.dataset.tema)
  botons.forEach((b) => {
    b.addEventListener("click", () => { if (arrel.dataset.tema !== b.dataset.tema) so(b.dataset.tema); posaTema(b.dataset.tema, true) })
    b.addEventListener("keydown", (e) => {
      if (!/^Arrow/.test(e.key)) return
      e.preventDefault(); const o = botons.find((x) => x !== b); o.focus(); posaTema(o.dataset.tema, true)
    })
  })

  // Idioma: en canviar, la pàgina queda a la mateixa alçada i no repeteix l'entrada
  $(".idioma a").forEach((a) => a.addEventListener("click", (e) => {
    if (a.getAttribute("aria-current")) return e.preventDefault()
    try { sessionStorage.setItem("canvi-idioma", String(scrollY)) } catch {}
  }))
  if (quiet) document.querySelector("[data-intro]")?.classList.add("tot") // abans de moure la pàgina: canvia l'alçada
  if (quiet) try {
    const y = +sessionStorage.getItem("canvi-idioma"); sessionStorage.removeItem("canvi-idioma")
    scrollTo({ top: y, behavior: "instant" })
  } catch {}

  // Entrada escalonada
  const acaba = (el) => el.classList.remove("e", "v")
  const blocs = $(".e")
  if (quiet || calma.matches || !("IntersectionObserver" in window)) blocs.forEach(acaba)
  else {
    let lliure = 0
    const mira = new IntersectionObserver((l) => {
      l.filter((x) => x.isIntersecting).sort((a, b) => blocs.indexOf(a.target) - blocs.indexOf(b.target)).forEach(({ target: el }) => {
        mira.unobserve(el)
        const ara = performance.now(), quan = Math.min(Math.max(ara, lliure), ara + 1100); lliure = quan + 70
        el.style.animationDelay = quan - ara + "ms"; el.classList.add("v")
        el.addEventListener("animationend", (e) => { if (e.target === el) { acaba(el); el.style.animationDelay = "" } })
      })
    }, { rootMargin: "0px 0px -6% 0px" })
    // el peu queda fora del marge inferior: s'ha de poder veure en arribar a baix
    const miraPeu = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { miraPeu.disconnect(); x.target.classList.add("v"); x.target.addEventListener("animationend", (e) => e.target === x.target && acaba(x.target)) } }))
    blocs.forEach((el) => (el.matches(".peu") ? miraPeu : mira).observe(el))
  }

  // Files: s'obre la que mires i es tanca l'anterior. Sempre en queda una d'oberta
  $("[data-files]").forEach((ul) => {
    const L = [...ul.children], D = L.map((l) => l.querySelector(".desc")), pes = L.map((l) => +l.classList.contains("obert")); let abans = 0
    // Totes les files es mouen al mateix ritme i els pesos sempre sumen 1: el que creix una és el que s'encongeix l'altra, també si es canvia de fila a mig moviment
    const pas = (t) => {
      const k = calma.matches ? 1 : 1 - Math.exp(-Math.min(t - abans, 50) / 85); abans = t; let queda = false
      L.forEach((l, i) => { const d = l.classList.contains("obert") - pes[i]; pes[i] = Math.abs(d) < .002 ? pes[i] + d : (queda ||= k < 1, pes[i] + d * k); D[i].style.gridTemplateRows = pes[i] + "fr" })
      abans = queda ? (requestAnimationFrame(pas), t) : 0
    }
    const obre = (l) => { if (l.classList.contains("obert")) return; L.forEach((x) => { x.classList.toggle("obert", x === l); x.querySelector("button").setAttribute("aria-expanded", x === l) }); if (!abans) { abans = performance.now(); requestAnimationFrame(pas) } }
    // Amb ratolí la llista té sempre la mateixa alçada i el que hi ha a sota no es mou mai (si un text té una línia més, ocupa l'espai de sota)
    const mida = () => { ul.style.height = ""; if (!matchMedia("(hover:hover)").matches) return; const h = L.map((l) => l.querySelector("p").offsetHeight), m = Math.max(...h); ul.style.height = L.reduce((s, l) => s + l.querySelector("h3").offsetHeight, 0) + m - Math.min(m - Math.min(...h), 30) + "px" }
    ul.classList.add("viu"); mida(); addEventListener("resize", mida); document.fonts?.ready.then(mida)
    L.forEach((l) => { l.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && obre(l)); l.querySelector("button").addEventListener("click", () => obre(l)) })
  })

  // Presentació: s'encén paraula a paraula en baixar
  const intro = document.querySelector("[data-intro]")
  // Programació: les lletres es barregen com codi i es tornen a escriure
  const barreja = (el) => {
    if (calma.matches || el.dataset.r) return
    const t = el.querySelector(".t"), bo = t.textContent, LL = "abcdefghijklmnopqrstuvwxyz01<>/{}"; let i = 0, n = 0; el.dataset.r = 1
    const pas = () => { if (i >= bo.length) { clearInterval(n); t.textContent = bo; delete el.dataset.r; return } t.textContent = [...bo].map((c, k) => (k < i ? c : LL[Math.random() * LL.length | 0])).join(""); i += .5 }
    pas(); n = setInterval(pas, 34)
  }
  // La firma s'escriu sola en entrar, traç a traç, un cop ja hi ha el nom i el botó
  const firma = document.querySelector("[data-firma]")
  if (firma) {
    if (quiet || calma.matches || !("IntersectionObserver" in window)) firma.classList.add("tot")
    else { const mira = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return
      mira.disconnect(); const T = $("mask path", firma), D = [1050, 330, 330, 480, 130]; let e = 700
      T.forEach((p, i) => { p.style.cssText = `--d:${D[i]}ms;--e:${e}ms`; e += D[i] + (i ? 50 : 90) })
      firma.querySelector(".tinta").setAttribute("mask", "url(#ploma)"); firma.classList.add("escriu")
      T.at(-1).addEventListener("animationend", () => { firma.classList.replace("escriu", "tot"); firma.querySelector(".tinta").removeAttribute("mask") }, { once: true })
    }, { threshold: .7 })
    mira.observe(firma) }
  }
  if (intro) {
    const trossos = $(".m,.dis,.gin", intro), primers = $(".m,.dis,.gin", intro.firstElementChild).length
    if (quiet || calma.matches) { intro.classList.add("tot"); trossos.forEach((el) => el.classList.add("ences")) }
    else {
      // els dibuixos no ocupen lloc fins que surten: es mira com quedarà tot acabat, es reserva l'alçada i es fixen els salts de línia, i així res no es mou de lloc
      const amples = new Set()
      const reserva = () => {
        amples.forEach((a) => a.cancel()); intro.style.minHeight = ""; $("br.fix", intro).forEach((x) => x.remove()); const nous = trossos.filter((el) => !el.classList.contains("ences")); nous.forEach((el) => el.classList.add("ences")); intro.classList.add("mesura", "tot")
        const h = intro.offsetHeight, salts = []; alt = parseFloat(getComputedStyle(intro).lineHeight); for (const p of intro.children) { const dalt = p.getBoundingClientRect().top; let x = 0; for (const el of $(".junt,.gin,.m", p)) { if (el.matches(".junt .m")) continue; const r = el.getBoundingClientRect(), l = Math.floor((r.top + r.height / 2 - dalt) / alt); if (l > x) salts.push(el); x = l } }
        salts.forEach((el) => { if (el.previousElementSibling?.tagName !== "BR") el.before(Object.assign(document.createElement("br"), { className: "fix" })) })
        intro.classList.remove("tot"); nous.forEach((el) => el.classList.remove("ences")); void intro.offsetHeight; intro.classList.remove("mesura"); intro.style.minHeight = h + "px"
      }
      reserva(); document.fonts?.ready.then(reserva); let w = innerWidth; addEventListener("resize", () => { if (w !== innerWidth) { w = innerWidth; reserva() } })
      let fets = 0, meta = 0, raf = 0, espera = 0
      const encen = (el) => el.classList.add("viu", "ences")
      // La paraula s'encén normal i tot seguit es transforma. El text i les paraules van en una sola fila: el text s'espera un moment a cadascuna i així mai no li passa al davant
      const transforma = (el) => {
        const parts = el.matches(".d-codi") ? [el.querySelector(".t")] : $(".canvi", el), ample = (x) => parseFloat(getComputedStyle(x).width), a = parts.map(ample)
        parts.forEach((x, i) => x.style.setProperty("--d", i * 90 + "ms")); encen(el)
        parts.map(ample).forEach((z, i) => { const m = parts[i].animate([{ width: a[i] + "px" }, { width: z + "px" }], { duration: 380, delay: i * 90, easing: "cubic-bezier(.23,1,.32,1)", fill: "backwards" }); amples.add(m); m.onfinish = m.oncancel = () => amples.delete(m) })
        if (el.matches(".d-codi")) barreja(el)
      }
      let pausa = 16
      const pas = (t) => {
        if (t - espera > pausa) {
          espera = t; pausa = 16
          for (let n = Math.max(1, Math.ceil((meta - fets) * .1)); n > 0 && fets < meta; n--) {
            const el = trossos[fets++]; if (el.matches(".m")) { encen(el); continue }
            el.classList.add("llum"); setTimeout(transforma, 60, el); pausa = meta - fets > 25 ? 60 : 90; break
          }
        }
        raf = fets < meta ? requestAnimationFrame(pas) : 0
      }
      // en baixar, una paraula animada compta com quatre de normals: té el seu tros de recorregut
      const pesos = trossos.slice(primers).map((el) => el.matches(".m") ? 1 : 4), total = pesos.reduce((a, b) => a + b, 0)
      const fins = (p) => { let q = p * total, i = 0; while (i < pesos.length && q >= pesos[i] - .01) q -= pesos[i++]; return primers + i }
      const mira = () => {
        const fi = Math.max(400, intro.getBoundingClientRect().bottom + scrollY - innerHeight * .62)
        const p = Math.min(1, scrollY / fi)
        meta = Math.max(meta, fins(p))
        if (!raf && fets < meta) raf = requestAnimationFrame(pas)
        if (p === 1) removeEventListener("scroll", mira)
      }
      setTimeout(() => { mira(); addEventListener("scroll", mira, { passive: true }) }, 650)
      // qui hi arriba amb el teclat ha de poder llegir l'enllaç
      intro.addEventListener("focusin", () => { meta = trossos.length; raf ||= requestAnimationFrame(pas) })
    }

    // Icones d'IA: una sola etiqueta que llisca d'una a l'altra
    const cartell = intro.querySelector(".cartell"), noms = $(".cartell .cinta-t>span", intro)
    $(".app", intro).forEach((a, i) => a.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return
      cartell.classList.toggle("llisca", cartell.classList.contains("surt") && !calma.matches); void cartell.offsetWidth
      const ample = noms[i].offsetWidth, g = cartell.parentElement.getBoundingClientRect(), m = ample / 2 + 8, x = g.left + a.offsetLeft + a.offsetWidth / 2
      cartell.style.left = Math.max(m, Math.min(arrel.clientWidth - m, x)) - g.left + "px" // a sota de la icona, sense sortir de la pantalla
      cartell.style.width = ample + "px"; cartell.firstElementChild.style.translate = -noms[i].offsetLeft + "px"; cartell.classList.add("surt")
    }))
    cartell?.parentElement.addEventListener("pointerleave", () => cartell.classList.remove("surt"))
    // Intel·ligència artificial: en passar-hi per sobre, les lletres es tornen uns i zeros i es refan soles
    $(".d-ia", intro).forEach((el) => el.addEventListener("pointerenter", () => {
      if (calma.matches || el.dataset.r || !el.classList.contains("ences")) return
      const t = el.querySelector(".t"), bo = t.textContent, r = document.createRange(), x0 = t.getBoundingClientRect().left; let i = 0, n = 0
      // on cau cada lletra: els números omplen només el tros que encara no s'ha refet i res no es mou
      const lloc = [...Array(bo.length + 1).keys()].map((k) => { r.setStart(t.firstChild, 0); r.setEnd(t.firstChild, k); return k ? r.getBoundingClientRect().right - x0 : 0 })
      el.dataset.r = 1; t.style.cssText = `width:${t.getBoundingClientRect().width}px;white-space:nowrap`; t.textContent = "01010101"; r.selectNodeContents(t); const xifra = r.getBoundingClientRect().width / 8
      const tros = (a, z) => { const k = Math.min(z, Math.max(a, Math.floor(i))); return bo.slice(a, k) + Array.from({ length: Math.max(0, Math.floor((lloc[z] - lloc[k]) / xifra)) }, () => Math.random() * 2 | 0).join("") }
      const pas = () => {
        if (i >= bo.length) { clearInterval(n); t.textContent = bo; t.removeAttribute("style"); delete el.dataset.r; return }
        const e = bo.indexOf(" "); t.textContent = e < 0 ? tros(0, bo.length) : tros(0, e) + " " + tros(e + 1, bo.length); i += .5
      }
      pas(); n = setInterval(pas, 34)
    }))
    $(".d-codi", intro).forEach((el) => el.addEventListener("pointerenter", () => el.classList.contains("ences") && barreja(el)))
    if ("IntersectionObserver" in window) new IntersectionObserver(([x]) => intro.classList.toggle("lluny", !x.isIntersecting)).observe(intro)
  }

  // Cintes de color. El navegador fa la vora dels traços grossos amb la targeta gràfica i surt esglaonada: es copien a una tela, on surt fina.
  // Les de l'entrada es dibuixen soles; les de mitja pàgina, segons es baixa, d'anada i de tornada i amb una mica d'inèrcia
  const cintes = $("[data-cintes] .cinta").map((svg) => ({ svg, trac: svg.firstElementChild, entra: !!svg.closest(".entra"), p: calma.matches ? 1 : 0, meta: calma.matches ? 1 : 0 }))
  if (cintes.length) {
    const munta = (c) => {
      const r = c.svg.getBoundingClientRect(); c.tela?.remove(); c.tela = null
      if (!r.width) return
      const caixa = c.svg.parentElement, o = caixa.getBoundingClientRect(), e = r.width / 520, gira = c.svg.matches(".curta"), b = c.trac.getBBox(), g = 32 * e + 2, d = Math.min(devicePixelRatio || 1, 3)
      const [a, z] = gira ? [r.right - (b.x + b.width) * e, r.right - b.x * e] : [r.left + b.x * e, r.left + (b.x + b.width) * e]
      const x0 = Math.max(0, Math.floor(a - g)), x1 = Math.min(arrel.clientWidth, Math.ceil(z + g)), y0 = Math.max(0, Math.floor(r.top + scrollY + b.y * e - g)) - scrollY, y1 = Math.ceil(r.top + (b.y + b.height) * e + g)
      if (x1 <= x0) return
      const t = document.createElement("canvas"), l = t.getContext("2d", { willReadFrequently: true })
      if (!l) return
      t.width = (x1 - x0) * d; t.height = (y1 - y0) * d; t.style.cssText = `left:${x0 - o.left}px;top:${y0 - o.top}px;width:${x1 - x0}px;height:${y1 - y0}px`
      l.setTransform(gira ? -e * d : e * d, 0, 0, e * d, ((gira ? r.right : r.left) - x0) * d, (r.top - y0) * d)
      const G = document.querySelector(c.trac.getAttribute("stroke").slice(4, -1)), q = l.createLinearGradient(...["x1", "y1", "x2", "y2"].map((k) => +G.getAttribute(k)))
      for (const s of G.children) q.addColorStop(+s.getAttribute("offset"), s.getAttribute("stop-color") + Math.round(255 * (s.getAttribute("stop-opacity") ?? 1)).toString(16).padStart(2, "0"))
      l.strokeStyle = q; l.lineWidth = 64; l.lineCap = l.lineJoin = "round"
      c.cami ??= new Path2D(c.trac.getAttribute("d")); if (!c.llarg) { c.llarg = c.trac.getTotalLength(); c.alts = [...Array(121).keys()].map((k) => c.trac.getPointAtLength(c.llarg * k / 120).y) }; c.l = l; c.tela = t; caixa.append(t); c.svg.classList.add("copiada")
    }
    const pinta = (c) => {
      if (!c.entra) c.trac.style.strokeDashoffset = 1.1 * (1 - c.p)
      if (!c.tela) return
      const { l } = c; l.save(); l.resetTransform(); l.clearRect(0, 0, c.tela.width, c.tela.height); l.restore()
      if (c.p > 0) { l.setLineDash(c.p < 1 ? [c.llarg * c.p, c.llarg * 2] : []); l.stroke(c.cami) }
    }
    const soles = cintes.filter((c) => c.entra), baixant = cintes.filter((c) => !c.entra); let raf = 0
    const surt = () => { let viu = false; for (const c of soles) { if (c.p === 1) continue; const a = c.trac.getAnimations()[0]; c.p = !a || a.playState === "finished" ? 1 : Math.max(0, 1 - parseFloat(getComputedStyle(c.trac).strokeDashoffset) / 1.1); pinta(c); viu ||= c.p !== 1 } if (viu) requestAnimationFrame(surt) }
    const mou = () => { let viu = false; for (const c of baixant) { const d = c.meta - c.p; if (!d) continue; c.p = Math.abs(d) < .001 ? c.meta : c.p + d * .11; pinta(c); viu ||= c.p !== c.meta } raf = viu ? requestAnimationFrame(mou) : 0 }
    const mira = () => {
      const alt = innerHeight, fi = scrollY + alt >= arrel.scrollHeight - 4
      for (const c of baixant) { const r = c.svg.getBoundingClientRect(); if (!r.width) continue
        // la punta va sempre a la mateixa alçada de la pantalla: es busca quin tros de traç hi arriba
        const y = (alt * .78 - r.top) / (r.width / 520), k = c.alts.findIndex((v) => v > y); c.meta = fi || k < 0 ? 1 : k ? (k - 1 + (y - c.alts[k - 1]) / (c.alts[k] - c.alts[k - 1])) / 120 : 0 }
      raf ||= requestAnimationFrame(mou)
    }
    cintes.forEach(munta); if (!calma.matches) mira(); if (quiet) baixant.forEach((c) => (c.p = c.meta)); cintes.forEach(pinta); surt()
    let mida = arrel.clientWidth + "/" + devicePixelRatio
    if (!calma.matches) addEventListener("scroll", mira, { passive: true })
    addEventListener("resize", () => { const m = arrel.clientWidth + "/" + devicePixelRatio; if (m !== mida) { mida = m; cintes.forEach(munta); cintes.forEach(pinta) } if (!calma.matches) mira() })
  }

  // Finestres amb vídeo: van en bucle mentre es veuen; si surten del tot de la pantalla, hi tornen des del principi. Amb moviment reduït, es queda la imatge
  const videos = document.querySelectorAll("[data-video]")
  if (videos.length && "IntersectionObserver" in window) {
    const veu = new Set(), posa = (v) => { if (veu.has(v) && !calma.matches) v.play().catch((e) => { if (e.name !== "AbortError") v.poster = v.dataset.video }); else v.pause() }
    videos.forEach((v) => { v.dataset.video = v.poster; if (!calma.matches) v.removeAttribute("poster") }) // comença des de la finestra buida, sense parpelleig
    const miraV = new IntersectionObserver((l) => l.forEach((x) => { const v = x.target; x.intersectionRatio >= .3 ? veu.add(v) : veu.delete(v); if (!x.isIntersecting && v.currentTime) { v.pause(); v.currentTime = 0 } posa(v) }), { threshold: [0, .3] })
    const aprop = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting && !calma.matches) { x.target.preload = "auto"; aprop.unobserve(x.target) } }), { rootMargin: "600px" })
    videos.forEach((v) => aprop.observe(v)); videos.forEach((v) => miraV.observe(v)); calma.addEventListener("change", () => videos.forEach((v) => { if (calma.matches) { v.poster = v.dataset.video; v.load() } posa(v) }))
  }

  // Tira de projectes
  const tira = document.querySelector("[data-tira]")
  if (tira) {
    const fletxes = $("[data-mou]"), max = () => tira.scrollWidth - tira.clientWidth
    const parades = () => { const v = parseFloat(getComputedStyle(tira).paddingLeft); return [...tira.children].map((c) => Math.min(max(), Math.max(0, c.offsetLeft - tira.offsetLeft - v))) }
    let anim = 0, desti = null, vel = 0
    // Només es llegeix el títol del projecte que hi ha al davant: els del costat s'esvaeixen en marxar, i així no en queda cap de tallat
    const titols = $(".peu-t", tira), pintaTitols = () => { const x = tira.scrollLeft, p = parades(), w = tira.firstElementChild.offsetWidth * .4; titols.forEach((el, i) => el.style.setProperty("--t", Math.max(0, 1 - Math.abs(x - p[i]) / w).toFixed(3))) }
    const estat = (x = tira.scrollLeft) => { fletxes[0].disabled = x < 4; fletxes[1].disabled = x > max() - 4 }
    const mou = (pas) => { cancelAnimationFrame(anim); let u = performance.now(); const f = (t) => { const dt = Math.min(.04, Math.max(0, t - u) / 1000); u = t; if (pas(dt)) anim = requestAnimationFrame(f); else { desti = null; vel = 0; estat() } }; anim = requestAnimationFrame(f) }
    // Fletxes: molla sense rebot. Si es torna a clicar a mig camí, segueix amb la velocitat que duia
    const ves = (d) => {
      desti = d; estat(d)
      if (calma.matches) { tira.scrollLeft = d; desti = null; return }
      let x = tira.scrollLeft; const W = 9.5
      mou((dt) => { const e = x - d, k = (vel + W * e) * dt, q = Math.exp(-W * dt); x = d + (e + k) * q; vel = (vel - W * k) * q; const fi = Math.abs(x - d) < .4 && Math.abs(vel) < 12; tira.scrollLeft = fi ? d : x; return !fi })
    }
    fletxes.forEach((b) => b.addEventListener("click", () => {
      so("fletxa")
      const x = desti ?? tira.scrollLeft, p = parades()
      ves(+b.dataset.mou > 0 ? p.find((y) => y > x + 4) ?? max() : p.findLast((y) => y < x - 4) ?? 0)
    }))
    const atura = () => { cancelAnimationFrame(anim); desti = null; vel = 0 }
    // Amb el ratolí s'arrossega i, en deixar-la anar, frena sola. Amb el dit ja ho fa el mòbil
    let agafa = null, arrossegat = false
    tira.addEventListener("dragstart", (e) => e.preventDefault())
    tira.addEventListener("pointerdown", (e) => { arrossegat = false; if (e.pointerType !== "mouse" || e.button) return; atura(); agafa = { x: e.clientX, de: tira.scrollLeft, rastre: [[e.timeStamp, e.clientX]] } })
    tira.addEventListener("pointermove", (e) => {
      if (!agafa) return
      if (!arrossegat) { if (Math.abs(e.clientX - agafa.x) < 5) return; arrossegat = true; agafa.x += Math.sign(e.clientX - agafa.x) * 5; tira.setPointerCapture(e.pointerId); tira.classList.add("agafada") }
      tira.scrollLeft = agafa.de - (e.clientX - agafa.x); agafa.rastre.push([e.timeStamp, e.clientX]); if (agafa.rastre.length > 40) agafa.rastre.shift()
    })
    const deixa = (e) => {
      if (!agafa) return
      const r = agafa.rastre.filter(([t]) => e.timeStamp - t < 90); agafa = null; tira.classList.remove("agafada")
      if (!arrossegat || calma.matches || r.length < 2 || e.type === "pointercancel") return estat()
      let x = tira.scrollLeft, v = -(r.at(-1)[1] - r[0][1]) / Math.max(16, e.timeStamp - r[0][0]) * 1000; v = Math.max(-4200, Math.min(4200, v))
      mou((dt) => { x += v * .36 * (1 - Math.exp(-dt / .36)); v *= Math.exp(-dt / .36); const m = max(); tira.scrollLeft = x; if (x <= 0 || x >= m) return false; return Math.abs(v) > 6 })
      desti = null
    }
    tira.addEventListener("pointerup", deixa); tira.addEventListener("pointercancel", deixa); tira.addEventListener("lostpointercapture", deixa)
    tira.addEventListener("click", (e) => { if (arrossegat) { arrossegat = false; e.preventDefault(); e.stopPropagation() } }, true) // arrossegar no obre el projecte
    tira.addEventListener("wheel", atura, { passive: true }); tira.addEventListener("touchstart", atura, { passive: true })
    tira.addEventListener("scroll", () => { pintaTitols(); if (desti === null) estat() }, { passive: true }); addEventListener("resize", () => { estat(); pintaTitols() }); estat(); pintaTitols()
  }

  // Peu: hora de Vic i targeta amb l'horari. Quan canvia el minut, només es mouen les xifres que canvien
  $("[data-horari]").forEach((d) => {
    const H = JSON.parse(d.dataset.horari), en = H.lang === "en", zona = { timeZone: "Europe/Madrid" }, hores = $("[data-hora]", d), graf = d.querySelector(".h-ara"), DIA = 864e5
    const parts = (x) => Object.fromEntries(new Intl.DateTimeFormat("en-CA", { ...zona, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(x).map((p) => [p.type, p.value]))
    const hora = (h, m) => en ? `${h % 12 || 12}${m === undefined ? "" : ":" + m} ${h < 12 ? "AM" : "PM"}` : m === undefined ? H.hora.replace("{n}", h) : `${String(h).padStart(2, "0")}:${m}`
    const obert = (x) => { const p = parts(x), n = new Date(`${p.year}-${p.month}-${p.day}T12:00Z`).getUTCDay() || 7; return H.dies.includes(n) && !H.festius.includes(p.month + "-" + p.day) }
    const escriu = (el, text) => { const vell = [...el.children].map((x) => x.textContent), nou = vell.length === text.length; if (vell.join("") !== text) el.replaceChildren(...[...text].map((c, i) => { const s = document.createElement("span"); s.textContent = c; if (nou && vell[i] !== c) s.className = "nou"; return s })) }
    $(".h-marca", d).forEach((m) => { const h = +m.dataset.h; m.textContent = en ? (h % 12 || 12) + (h < 12 ? "a" : "p") : h + " h" })
    const pinta = () => {
      const ara = new Date(), p = parts(ara), h = +p.hour, x = h + p.minute / 60, avui = obert(ara), dins = avui && x >= H.de && x < H.a
      hores.forEach((el) => { escriu(el, hora(h, p.minute)); el.dateTime = p.hour + ":" + p.minute })
      graf.style.setProperty("--ara", x / .24 + "%"); $(".h-marca", d).forEach((m) => m.classList.toggle("amaga", Math.abs(m.dataset.h - x) < 3.2))
      d.querySelector("[data-dia]").textContent = new Intl.DateTimeFormat(H.lang, { ...zona, weekday: "short", day: "numeric", month: "short" }).format(ara)
      let q = ""; if (!dins && !(avui && x < H.de)) { let n = 1; while (n < 15 && !obert(new Date(+ara + n * DIA))) n++; q = (n === 1 ? H.dema : (H.dia || "") + new Intl.DateTimeFormat(H.lang, { ...zona, weekday: "long" }).format(new Date(+ara + n * DIA))) + " " }
      d.querySelector("[data-estat]").textContent = dins ? H.on.replace("{h}", hora(H.a)) : H.off.replace("{q}", q).replace("{h}", hora(H.de))
      d.classList.toggle("tancat", !dins); $("[data-punt]").forEach((x) => (x.hidden = !dins)); d.classList.toggle("festa", !avui)
    }
    pinta(); setInterval(pinta, 1000)
    const b = d.querySelector("button"), obre = (o) => { d.classList.toggle("obert", o); b.setAttribute("aria-expanded", o) }
    d.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && obre(true)); d.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && obre(false))
    b.addEventListener("click", (e) => obre(e.detail && matchMedia("(hover:hover)").matches ? true : !d.classList.contains("obert")))
    addEventListener("keydown", (e) => e.key === "Escape" && obre(false)); addEventListener("pointerdown", (e) => !d.contains(e.target) && obre(false)); d.addEventListener("focusout", (e) => !d.contains(e.relatedTarget) && !d.matches(":hover") && obre(false))
  })
  $("[data-dalt]").forEach((b) => b.addEventListener("click", () => scrollTo({ top: 0, behavior: calma.matches ? "instant" : "smooth" })))
})()
