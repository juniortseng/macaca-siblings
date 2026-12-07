/* MACACA 同款不同色色票 v3.2.5(2026-12-07:新季頁原生色票後的第一段間距多 4px → 收齊成 32px;新季頁拿掉未選色票的淡灰外框、圓點統一極淡細邊)
 * v3.2.4(2026-11-23:單色款商品頁也把文字按鈕換成一顆色塊;列表頁、沒有規格的頁面不動)
 * v3.2.3(2026-11-22:舊季商品頁文字按鈕只有自己一色時藏起來,只留色票列,跟新季同樣子)
 * v3.2.2(2026-11-22:色票 0.4 秒淡入;自建的色票列從 0 滑開到原本高度,下方內容不再一下子被推開;有原生色票的商品頁先等原生出現,不先自建)
 * v3.2.1(2026-11-22:原生色票比我們晚畫出來時,拿掉誤建的那列、改接在原生色票後面,修色票重複)
 * v3.2(2026-10-20:修 Mac 上商品頁色票列重複出現;舊版 Safari 改用 jpg;分類頁滑過色票時主圖與滑入圖一起換)
 * v3.1(2026-10-19:沒有規格的配件頁也建一列「顏色 : X」+ 色票)
 * 作用:商品分類頁/列表的卡片、商品頁的「顏色」列,補上同款其他顏色的色票;點了跳到那個顏色的商品頁。
 * 資料:siblings.json(每晚由 build_style_siblings.py 產生,放在 CFG.url;enabled=false 為總開關)。
 * 色票:①有「規格選項圖片」用它(新季) ②沒有但 colour_codes.json 有核准色碼 → 純色圓點(hex) ③都沒有 → 商品封面 60×60 縮圖。
 * 版型差異:
 *   新季卡片已有 product-list-variation-selector → 接在後面;舊季卡片沒有 → 自己在價格下方建一列(同樣 class)。
 *   新季商品頁有 .Variation-container(圖片選項)→ 接在後面;舊季是文字標籤 → 在 .select-box 後面自己建一列。
 * 安全:找不到預期元素就什麼都不做;try/catch 包住;重複注入用 data-mc-sib 防呆。
 */
(function () {
  'use strict';
  var CFG = {
    url: 'https://juniortseng.github.io/macaca-siblings/siblings.json', // ← GitHub Pages 網址
    mark: 'data-mc-sib'
  };
  if (!/macaca\.com\.tw$/.test(location.hostname)) return;
  try { if (localStorage.getItem('mcSibOff') === '1') return; } catch (e) {}
  if (window.__mcSiblingsLoaded) return;
  window.__mcSiblingsLoaded = true;

  // 10/20:SHOPLINE 對 Safari 15.6 以下給 jpg(mainConfig.webpSupported 不是 true),照它切換,否則舊 Mac 色票是空白
  var EXT = (window.mainConfig && window.mainConfig.webpSupported !== true) ? '.jpg' : '.webp?source_format=jpg';
  function thumb(mid, s) { var m = s.swatch || (!s.hex && s.cover); return m ? 'https://shoplineimg.com/' + mid + '/' + m + '/60x60' + EXT : ''; }
  function cover(mid, s) { return s.cover ? 'https://shoplineimg.com/' + mid + '/' + s.cover + '/750x' + EXT : ''; }
  function esc(s) { return String(s || '').replace(/"/g, '&quot;'); }
  function multi(data, k) { return (data.styles[k] || []).length >= 2; }   // 11/23:資料裡多了單色款,列表頁只處理多色款
  function hasThumb(s) { return !!(s.swatch || s.hex || s.cover); }
  function useDot(s) { return !s.swatch && !!s.hex; }   // 沒有選項圖片、但有核准色碼 → 純色圓點

  /* ---------- 列表卡 ---------- */
  function plpItem(mid, s, isSelf) {
    var a = document.createElement('a');
    a.className = 'product-list-variant-selector-item mc-sib-item' + (isSelf ? ' selected-variation mc-sib-self' : '') + (s.soldout ? ' mc-sib-soldout' : '');
    a.href = isSelf ? 'javascript:void(0);' : s.url;
    a.title = s.color + (s.soldout ? '(售完)' : '');
    a.innerHTML = useDot(s)
      ? '<div class="product-list-variant-selector-image"><div class="mc-sib-dot" title="' + esc(s.color) + '" style="background:' + esc(s.hex) + '"></div></div>'
      : '<div class="product-list-variant-selector-image"><img loading="lazy" alt="' + esc(s.color) + '" src="' + thumb(mid, s) + '"></div>';
    return a;
  }
  function decoratePLP(data) {
    // 新季:已有原生色票列
    var sels = document.querySelectorAll('product-list-variation-selector[product_id]');
    for (var i = 0; i < sels.length; i++) {
      var sel = sels[i];
      if (sel.hasAttribute(CFG.mark)) continue;
      var pid = sel.getAttribute('product_id'), k = data.by_id[pid];
      if (!k || !multi(data, k)) continue;
      var scroll = sel.querySelector('.product-list-variant-selector-scrollable');
      if (!scroll || !sel.querySelector('a.product-list-variant-selector-item')) continue;
      sel.setAttribute(CFG.mark, '1');
      var list = sel.querySelector('.product-list-variant-selector-list'); if (list) list.style.maxWidth = '100%';
      appendSiblings(data, k, pid, scroll, sel.closest('.product-item'), false);
    }
    // 舊季:卡片沒有色票列,自己建
    var slid = [];
    var tiles = document.querySelectorAll('.product-item product-item[product-id]');
    for (var j = 0; j < tiles.length; j++) {
      var pi = tiles[j], wrap = pi.closest('.product-item');
      if (!wrap || wrap.hasAttribute(CFG.mark) || wrap.querySelector('product-list-variation-selector')) continue;
      var pid2 = pi.getAttribute('product-id'), k2 = data.by_id[pid2];
      if (!k2 || !multi(data, k2)) continue;
      var anchor = wrap.querySelector('.quick-cart-price') || wrap.querySelector('.info-box-inner-wrapper .title');
      if (!anchor) continue;
      wrap.setAttribute(CFG.mark, '1');
      var row = document.createElement('div');
      row.className = 'product-list-variant-selector-container mc-sib-row';
      row.innerHTML = '<div class="product-list-variant-selector-wrapper"><div class="product-list-variant-selector-list" style="max-width:100%"><div class="product-list-variant-selector-scrollable"></div></div></div>';
      anchor.parentNode.insertBefore(row, anchor.nextSibling);
      appendSiblings(data, k2, pid2, row.querySelector('.product-list-variant-selector-scrollable'), wrap, true);
      slid.push(row);
    }
    slideInMany(slid);
  }
  function appendSiblings(data, k, pid, scroll, tile, includeSelf) {
    var mains = tile ? findMainImgs(tile) : [];
    var sibs = data.styles[k] || [];
    for (var j = 0; j < sibs.length; j++) {
      var s = sibs[j];
      if (s.id === pid && !includeSelf) continue;
      if (!hasThumb(s)) continue;
      var a = plpItem(data.mid, s, s.id === pid);
      if (s.id !== pid && s.cover) for (var q = 0; q < mains.length; q++) bindHover(a, mains[q], cover(data.mid, s));
      scroll.appendChild(a);
    }
  }
  // 10/20:卡片有兩張圖(主圖 + 滑鼠移入時蓋上來的第二張),只換主圖會被第二張蓋住 → 全部一起換
  function findMainImgs(tile) {
    var out = [], imgs = tile.querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) if (imgs[i].clientWidth > 100) out.push(imgs[i]);
    if (out.length) return out;
    // SHOPLINE 版型用 background-image(.boxify-image)
    var bx = tile.querySelectorAll('.boxify-image');
    for (var j = 0; j < bx.length; j++) out.push(bx[j]);
    return out;
  }
  function bindHover(a, el, src) {
    var isImg = el.tagName === 'IMG';
    a.addEventListener('mouseenter', function () {
      if (!el.getAttribute('data-mc-orig')) el.setAttribute('data-mc-orig', isImg ? el.src : el.style.backgroundImage);
      if (isImg) { el.removeAttribute('srcset'); el.src = src; } else { el.style.backgroundImage = 'url("' + src + '")'; }
    });
    a.addEventListener('mouseleave', function () {
      var o = el.getAttribute('data-mc-orig'); if (!o) return;
      if (isImg) el.src = o; else el.style.backgroundImage = o;
    });
  }

  /* ---------- 商品頁 ---------- */
  function pdpItem(mid, s, isSelf) {
    var a = document.createElement('a');
    a.className = 'Variation-wrap mc-sib-item' + (isSelf ? ' mc-sib-self' : '') + (s.soldout ? ' mc-sib-soldout' : '');
    a.href = isSelf ? 'javascript:void(0);' : s.url;
    a.title = s.color + (s.soldout ? '(售完)' : '');
    a.setAttribute('data-original-title', s.color);
    var bg = useDot(s) ? 'background-color:' + esc(s.hex) : 'background-image:url(\'' + thumb(mid, s) + '\')';
    a.innerHTML = '<div class="Variation-border' + (isSelf ? ' selected' : '') + '"></div><div class="Variation-thumb' + (useDot(s) ? ' mc-sib-dot' : '') + '" style="' + bg + '"></div>';
    return a;
  }
  // 11/22:舊季文字按鈕只有自己一色 → 藏起來,色票列當作顏色選擇(跟新季一樣);高度差不多(40→35),直接換不滑
  function unifyOld(root) {
    var box = root.querySelector('.select-box'), row = root.querySelector('.mc-sib-row');
    if (!box || !row || box.classList.contains('mc-sib-hidebox')) return false;
    if (box.querySelectorAll('.variation-label').length !== 1 || !row.querySelector('.mc-sib-self')) return false;
    box.classList.add('mc-sib-hidebox'); row.classList.add('mc-sib-unified');
    return true;
  }
  function decoratePDP(data) {
    var pid = (window.mainConfig && window.mainConfig.trackerEventData && window.mainConfig.trackerEventData['Product ID']) || '';
    var k = data.by_id[pid];
    if (!k) return;
    var root = document.querySelector('[sl-component-begin="variation-selector"]');
    if (!root) { decorateNoOption(data, k, pid); return; }
    // 10/20:規格選單比較晚出現時,先前誤判成「沒有規格」補的那列要拿掉(Mac 上曾出現兩排色票)
    var stray = document.querySelectorAll('.mc-sib-noopt');
    for (var x = 0; x < stray.length; x++) stray[x].parentNode.removeChild(stray[x]);
    var actsMarked = document.querySelectorAll('.product-detail-actions[' + CFG.mark + ']');
    for (var y = 0; y < actsMarked.length; y++) actsMarked[y].removeAttribute(CFG.mark);
    // 11/22:原生色票比我們晚畫出來(宏鈞 iPhone 無痕實際發生)→ 先前誤判成舊季、自建了一整列(含自己這色)→ 拿掉,改接在原生色票後面
    if (root.hasAttribute(CFG.mark) && root.querySelector('.Variation-container:not(.mc-sib-row) .Variation-wrap:not(.mc-sib-item)')) {
      var late = root.querySelectorAll('.mc-sib-row');
      if (late.length) { for (var z = 0; z < late.length; z++) late[z].parentNode.removeChild(late[z]); root.removeAttribute(CFG.mark); }
      var hid = root.querySelectorAll('.mc-sib-hidebox'); for (var hz = 0; hz < hid.length; hz++) hid[hz].classList.remove('mc-sib-hidebox');
    }
    if (root.hasAttribute(CFG.mark)) unifyOld(root);
    if (root.hasAttribute(CFG.mark) || root.closest('.quick-cart')) return;
    var sibs = data.styles[k] || [];
    var container = root.querySelector('.Variation-container');
    if (container && root.querySelector('.Variation-wrap')) {
      // 新季:接在原生色票後面
      root.setAttribute(CFG.mark, '1');
      for (var j = 0; j < sibs.length; j++) if (sibs[j].id !== pid && hasThumb(sibs[j])) container.appendChild(pdpItem(data.mid, sibs[j], false));
    } else {
      // 舊季:文字標籤,自己在下面建一列(含自己這色,打勾)
      // 11/22:自己這色在 siblings.json 有選項圖(swatch)= 這頁應該有原生色票,只是還沒畫出來 → 頁面穩定前先等,不先自建再拆
      for (var q = 0; q < sibs.length; q++) if (sibs[q].id === pid && sibs[q].swatch && !pageSettled) return;
      var box = root.querySelector('.select-box');
      if (!box) return;
      if (!pageSettled && !box.querySelector('.variation-label')) return;
      if (!multi(data, k)) {
        var lb = box.querySelectorAll('.variation-label'), me = null;
        if (!lb.length) return;   // 標籤還沒畫出來 → 下一輪再判斷(Fable)
        for (var w = 0; w < sibs.length; w++) if (sibs[w].id === pid) me = sibs[w];
        if (!me || lb.length !== 1 || (lb[0].textContent || '').replace(/\s+/g, '') !== String(me.color || '').replace(/\s+/g, '')) { root.setAttribute(CFG.mark, '1'); return; }
      }
      root.setAttribute(CFG.mark, '1');
      var row = document.createElement('div');
      row.className = 'Variation-container mc-sib-row';
      for (var m = 0; m < sibs.length; m++) if (hasThumb(sibs[m])) row.appendChild(pdpItem(data.mid, sibs[m], sibs[m].id === pid));
      box.parentNode.insertBefore(row, box.nextSibling);
      if (!unifyOld(root)) slideIn(row);
    }
    // 宏鈞 10/15 最終(GTM 版本 43):「➤ 更多顏色選擇」連結保留,不隱藏
  }

  // 10/19:完全沒有規格的商品(配件,例 綿雲髮飾圈圈)頁面沒有選擇區 → 在購買區、數量上方自己建「顏色 : X」+ 色票列
  function decorateNoOption(data, k, pid) {
    // 10/20:等頁面完全載入 1.5 秒後才判斷「沒有規格」,避免規格選單還沒畫出來就誤判
    if (!pageSettled || !multi(data, k)) return;
    var acts = document.querySelector('.ProductDetail-product-info .product-detail-actions');
    if (!acts || acts.hasAttribute(CFG.mark) || acts.closest('.quick-cart')) return;
    var sibs = data.styles[k] || [], self = null;
    for (var i = 0; i < sibs.length; i++) if (sibs[i].id === pid) self = sibs[i];
    acts.setAttribute(CFG.mark, '1');
    var lang = (document.documentElement.getAttribute('lang') || '').toLowerCase();
    var wrap = document.createElement('div'); wrap.className = 'mc-sib-noopt';
    var label = document.createElement('div'); label.className = 'variation_title mc-sib-label';
    label.textContent = (lang.indexOf('ja') === 0 ? 'カラー' : lang.indexOf('en') === 0 ? 'Color' : '顏色') + ' : ' + ((self && self.color) || '');
    var row = document.createElement('div'); row.className = 'Variation-container mc-sib-row';
    for (var m = 0; m < sibs.length; m++) if (hasThumb(sibs[m])) row.appendChild(pdpItem(data.mid, sibs[m], sibs[m].id === pid));
    wrap.appendChild(label); wrap.appendChild(row);
    var anchor = acts.querySelector('.product-variation-dropdown') || acts.querySelector('.quantity');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(wrap, anchor); else acts.insertBefore(wrap, acts.firstChild);
    slideIn(wrap);
  }

  // 11/22:自建的色票列插進去會把下方內容一下子推開 → 量好高度,從 0 滑開到原本高度(含上下外距)
  function slideInMany(els) {
    if (!els.length || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    var todo = [];
    for (var i = 0; i < els.length; i++) {
      var h = els[i].offsetHeight; if (!h) continue;
      var cs = getComputedStyle(els[i]); todo.push([els[i], h, cs.marginTop, cs.marginBottom]);
    }
    for (var a = 0; a < todo.length; a++) { var st = todo[a][0].style; st.overflow = 'hidden'; st.height = '0px'; st.marginTop = '0px'; st.marginBottom = '0px'; }
    if (todo.length) void todo[0][0].offsetHeight;
    for (var b = 0; b < todo.length; b++) {
      var t = todo[b], s2 = t[0].style;
      s2.transition = 'height .3s ease-out, margin .3s ease-out'; s2.height = t[1] + 'px'; s2.marginTop = t[2]; s2.marginBottom = t[3];
    }
    setTimeout(function () {
      for (var c = 0; c < todo.length; c++) { var s3 = todo[c][0].style; s3.transition = ''; s3.height = ''; s3.overflow = ''; s3.marginTop = ''; s3.marginBottom = ''; }
    }, 380);
  }
  function slideIn(el) { if (el) slideInMany([el]); }

  function injectCSS() {
    var css = '.mc-sib-item{display:inline-block;cursor:pointer}' +
      // 純色圓點:列表卡沿用選項圖片的容器尺寸;商品頁沿用 .Variation-thumb 的尺寸;都加一圈淡邊讓淺色也看得到
      '.product-list-variant-selector-image .mc-sib-dot{display:block;width:100%;height:100%;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.14)}' +
      '.Variation-thumb.mc-sib-dot{box-shadow:inset 0 0 0 1px rgba(0,0,0,.14)}' +
      '.mc-sib-self{cursor:default}' +
      '.mc-sib-row.product-list-variant-selector-container{margin-top:6px}' +
      '.mc-sib-row .product-list-variant-selector-item{display:inline-block}' +
      '.mc-sib-row.Variation-container{margin:6px 0 10px}' +
      '.mc-sib-noopt{margin:4px 0 12px}.mc-sib-noopt .mc-sib-label{font-size:13px;color:#999}' +
      // 舊季商品頁沒有圖片選項的 CSS,自己補(尺寸照新季原生:38px 外框、30px 圓圖)
      '.mc-sib-row .Variation-wrap{display:inline-block;width:38px;height:38px;position:relative;margin:0 2px 0 0;vertical-align:top}' +
      '.mc-sib-row .Variation-thumb{position:absolute;left:4px;top:4px;width:30px;height:30px;border-radius:50%;background-size:cover;background-position:center}' +
      '.mc-sib-row .Variation-border{position:absolute;left:0;top:0;width:38px;height:38px;border-radius:50%;border:1px solid transparent;box-sizing:border-box}' +
      '.mc-sib-row .Variation-border.selected{border-color:#333}' +
      '.mc-sib-soldout .product-list-variant-selector-image img,.mc-sib-soldout .Variation-thumb{opacity:.35}' +
      '.mc-sib-soldout{position:relative}' +
      '.mc-sib-soldout:after{content:"";position:absolute;left:18%;right:18%;top:50%;height:1px;background:#999;transform:rotate(-45deg)}' +
      // 11/22:色票是頁面載入後才補上,淡入取代突然出現(只淡每顆色票;不寫 to/fill,結束回到原本的 opacity)
      '@keyframes mcSibIn{from{opacity:0}}.mc-sib-item,.mc-sib-noopt .mc-sib-label{animation:mcSibIn .4s ease-out}' +
      '@media (prefers-reduced-motion:reduce){.mc-sib-item,.mc-sib-noopt .mc-sib-label{animation:none}}' +
      // 11/22:舊季統一成新季樣子:藏只有一個選項的文字按鈕,色票列上下距離照新季原生色票(標題到圓點 0、圓點到「尺寸」15px,11/22 實測)
      '.mc-sib-hidebox{display:none!important}.mc-sib-row.mc-sib-unified.Variation-container{margin:0 0 15px}' +
      // 12/7:新季頁原生色票後面有空白字元(inline-block 多 4px),第一段間距 36、自建之間 32 → 原生後的第一顆往左收 4px,全部 32(跟舊季自建列一樣)
      '.Variation-wrap:not(.mc-sib-item)+.Variation-wrap.mc-sib-item{margin-left:-4px}' +
      // 12/7 宏鈞「使用沒有灰框的樣子」:新季頁沒選中的色票拿掉 2px 淡灰外框(跟舊季自建列一樣);
      // 圓點統一一圈極淡細邊(14% 黑,跟純色圓點原本的一樣),白/米白在白底才看得到
      '.Variation-wrap .Variation-border:not(.selected){border-color:transparent}' +
      '.Variation-wrap .Variation-thumb{border-color:rgba(0,0,0,.14)}' +
      '.mc-sib-row .Variation-thumb{box-shadow:inset 0 0 0 1px rgba(0,0,0,.14)}' +
      // Fable:純色圓點接在原生後面會同時有邊框+內陰影(變粗)→ 邊框透明;售完淺色圖片色票只剩 .35 透明度的細邊幾乎看不到 → 售完留一圈極淡外框
      '.Variation-wrap .Variation-thumb.mc-sib-dot{border-color:transparent}' +
      '.mc-sib-soldout .Variation-border:not(.selected){border-color:rgba(0,0,0,.1)}';
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  }

  var pageSettled = false, tickRef = null;
  function settle() { setTimeout(function () { pageSettled = true; if (tickRef) tickRef(); }, 1500); }
  if (document.readyState === 'complete') settle(); else window.addEventListener('load', settle);

  function run(data) {
    if (!data || data.enabled !== true || !data.by_id || !data.styles) return;
    injectCSS();
    var tick = tickRef = function () { try { decoratePLP(data); decoratePDP(data); } catch (e) { if (window.__mcSiblingsDebug) console.log('[mc-sib]', e); } };
    tick();
    var mo = new MutationObserver(function () { clearTimeout(mo._t); mo._t = setTimeout(tick, 150); });
    mo.observe(document.body, { childList: true, subtree: true });
  }
  function start() {
    var data = window.__mcSiblingsData; // 測試用:直接塞資料就不抓網路
    if (data) return run(data);
    fetch(CFG.url, { cache: 'default', credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }).then(run).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
