// Builds the static SEO / GEO landing pages in public/ (plain HTML, readable without JavaScript,
// so search engines and AI crawlers see the full text).
//   node scripts/build-seo-pages.mjs
// Edit the texts here, run the script, commit both this file and the generated pages.
// Keep public/sitemap.xml in step when a page is added or removed.
import { writeFileSync } from 'node:fs';

const SITE = 'https://trochoigiadinh.com';
const UPDATED = '2026-12-13';
const UPDATED_VI = '13/12/2026';

const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Text with <b>/<a> tags reduced to plain words (for JSON-LD answers). */
const plain = (s) => s.replace(/<[^>]+>/g, '');

const CSS = `body{font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;max-width:760px;margin:0 auto;padding:16px 16px 48px;line-height:1.65;color:#1f2937;background:#fff8e7;font-size:18px}
a{color:#b45309}nav.crumb{font-size:.9em;color:#6b7280}h1{font-size:1.7em;line-height:1.25;margin:.4em 0}
h2{font-size:1.25em;margin-top:1.6em}h3{font-size:1.05em;margin:1.2em 0 .3em}.lead{font-size:1.08em}
.muted{color:#6b7280;font-size:.9em}.cta{display:inline-block;background:#ffb703;color:#1f2937;font-weight:700;
text-decoration:none;padding:12px 22px;border-radius:999px;margin:8px 8px 8px 0;box-shadow:0 2px 0 #d48a00}
.box{background:#fff;border:2px solid #f1e4c4;border-radius:14px;padding:4px 18px;margin:16px 0}
table{border-collapse:collapse;width:100%;background:#fff}td,th{border:1px solid #e5d9bf;padding:8px;text-align:left;vertical-align:top}
footer{margin-top:48px;border-top:2px solid #e5d9bf;padding-top:12px;font-size:.9em;color:#6b7280}`;

const OTHER = [
  ['tro-choi-dan-gian-gia-dinh.html', 'Trò chơi dân gian cho cả gia đình'],
  ['luat-choi-co-ganh.html', 'Luật chơi Cờ Gánh'],
  ['cach-choi-co-ca-ngua.html', 'Cách chơi Cờ Cá Ngựa'],
  ['luat-choi-o-an-quan.html', 'Luật chơi Ô Ăn Quan'],
];

function page({ slug, title, description, h1, crumb, lead, body, faq, cta }) {
  const url = `${SITE}/${slug}`;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: h1,
        description,
        inLanguage: 'vi',
        datePublished: UPDATED,
        dateModified: UPDATED,
        mainEntityOfPage: url,
        image: `${SITE}/og-image.png`,
        author: { '@type': 'Organization', name: 'Trò Chơi Gia Đình', url: `${SITE}/` },
        publisher: { '@type': 'Organization', name: 'Trò Chơi Gia Đình', url: `${SITE}/` },
        about: { '@id': `${SITE}/#webapp` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Trò Chơi Gia Đình', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: crumb, item: url },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: faq.map(([q, a]) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: plain(a) },
        })),
      },
    ],
  };
  const others = OTHER.filter(([s]) => s !== slug)
    .map(([s, t]) => `<li><a href="/${s}">${t}</a></li>`)
    .join('');
  return `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<meta property="og:locale" content="vi_VN">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(h1)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="Trò Chơi Gia Đình">
<meta property="og:image" content="${SITE}/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>${CSS}</style>
</head><body>
<nav class="crumb"><a href="/">Trò Chơi Gia Đình</a> › ${crumb}</nav>
<main>
<h1>${h1}</h1>
<p class="lead">${lead}</p>
<p><a class="cta" href="${cta[0]}">${cta[1]}</a></p>
<p class="muted">Cập nhật: ${UPDATED_VI} · Miễn phí, không quảng cáo, không cần tài khoản.</p>
${body}
<h2>Câu hỏi thường gặp</h2>
${faq.map(([q, a]) => `<h3>${q}</h3>\n<p>${a}</p>`).join('\n')}
<p><a class="cta" href="${cta[0]}">${cta[1]}</a></p>
</main>
<footer><p>Xem thêm:</p><ul>${others}</ul>
<p><a href="/">trochoigiadinh.com</a> · <a href="/privacy.html">Quyền riêng tư</a> · <a href="/support.html">Hỗ trợ</a></p></footer>
</body></html>
`;
}

const ROOM =
  'Bấm <b>Chơi với bạn</b>, chọn <b>Tạo phòng</b> để nhận mã phòng 4 số, rồi gửi mã (hoặc đường link, mã QR) cho người thân qua Zalo, Messenger. Người nhận mở trochoigiadinh.com, bấm <b>Vào phòng</b> và nhập mã. Khi mọi người đã bấm <b>Sẵn sàng</b>, ván cờ bắt đầu. Không cần cài app, không cần email hay số điện thoại.';

const pages = [
  {
    slug: 'luat-choi-co-ganh.html',
    title: 'Luật Chơi Cờ Gánh Chi Tiết & Chơi Cờ Gánh Online Miễn Phí',
    description:
      'Luật chơi Cờ Gánh dân gian: bàn 5x5, mỗi bên 8 quân, cách gánh, vây (chẹt) và mở thế. Chơi Cờ Gánh online miễn phí với máy hoặc người thân, không cần tải app.',
    h1: 'Luật chơi Cờ Gánh chi tiết và cách chơi Cờ Gánh online',
    crumb: 'Luật chơi Cờ Gánh',
    lead: 'Cờ Gánh là trò chơi dân gian Việt Nam cho 2 người, chơi trên bàn cờ 5x5 gồm 25 giao điểm, mỗi bên 8 quân. Mỗi lượt đi một quân sang điểm trống kề bên theo đường kẻ. Đi vào giữa hai quân đối phương thẳng hàng thì "gánh" được cả hai, quân bị bắt đổi sang màu của mình. Bên nào chiếm hết quân đối phương là thắng.',
    cta: ['/#/coganh', '⚫ Chơi Cờ Gánh ngay'],
    body: `<h2>Bàn cờ và cách xếp quân</h2>
<p>Bàn Cờ Gánh là một hình vuông chia 4x4 ô, tạo thành 5x5 = 25 giao điểm. Quân cờ đặt trên giao điểm, không đặt trong ô. Ngoài đường ngang và dọc, bàn có các đường chéo nối một số giao điểm (các điểm "chẵn" như 4 góc và điểm giữa), nên không phải điểm nào cũng đi chéo được.</p>
<p>Mỗi bên có 8 quân, tổng cộng 16 quân. Quân của mỗi bên xếp kín một cạnh bàn (5 quân) và 3 điểm ở hai cạnh bên gần mình, giống hình chữ U ôm lấy nửa bàn. Hàng giữa còn trống để hai bên tiến quân.</p>
<h2>Cách đi quân</h2>
<p>Hai bên lần lượt đi. Mỗi lượt chỉ được đi một quân sang một giao điểm trống ngay bên cạnh, dọc theo đường kẻ (ngang, dọc hoặc chéo nếu có đường chéo). Không được nhảy qua quân khác và không được đi hai bước.</p>
<h2>Gánh là gì?</h2>
<p>Gánh xảy ra khi bạn đi một quân vào giữa hai quân của đối phương nằm thẳng hàng với nó (cùng một đường ngang, dọc hoặc chéo). Hai quân đó bị "gánh" và đổi thành quân của bạn. Một nước đi có thể gánh nhiều cặp cùng lúc nếu quân của bạn đứng giữa nhiều cặp. Tên "gánh" lấy từ hình ảnh chiếc đòn gánh: quân của bạn là vai, hai quân hai bên là hai chiếc thúng.</p>
<h2>Vây (chẹt) là gì?</h2>
<p>Vây, còn gọi là chẹt, xảy ra khi một nhóm quân của đối phương bị bao kín, không còn quân nào đi được. Cả nhóm quân bị vây đổi thành quân của bạn. Vây thường dùng để bắt những quân nằm sát góc hoặc cạnh bàn.</p>
<h2>Mở thế (bắt buộc gánh)</h2>
<p>Mở là luật bẫy: nếu đối phương vừa đi một nước để hở chỗ cho bạn gánh, thì ở lượt này bạn bắt buộc phải đi một nước gánh. Người chơi giỏi dùng luật mở để dụ đối phương đi vào chỗ mình muốn, rồi phản công bằng một nước gánh hoặc vây lớn hơn.</p>
<h2>Thắng, thua và hòa</h2>
<p>Quân bị bắt không bị bỏ ra ngoài mà đổi màu, nên số quân trên bàn luôn là 16. Bên nào chiếm được hết 16 quân là thắng. Trên trochoigiadinh.com, ván cờ được tính hòa nếu 100 nước liền không có quân nào đổi màu, hoặc cùng một thế cờ lặp lại 3 lần.</p>
<h2>Mẹo chơi Cờ Gánh cho người mới</h2>
<ul><li>Giữ các quân đi thành nhóm, tránh để một quân lẻ đứng giữa hai đường trống.</li>
<li>Chiếm điểm giữa bàn: từ đây có 8 hướng đi nên dễ gánh và khó bị vây.</li>
<li>Trước khi đi, nhìn xem nước đó có để hở chỗ cho đối phương "mở" hay không.</li></ul>
<h2>Chơi Cờ Gánh online trên trochoigiadinh.com</h2>
<div class="box"><p><b>Chơi với máy:</b> chọn 1 trong 3 mức Dễ, Vừa, Khó. <b>Chơi cùng máy:</b> hai người ngồi chung một điện thoại hoặc máy tính bảng. <b>Chơi với bạn ở xa:</b> ${ROOM}</p></div>`,
    faq: [
      [
        'Cờ Gánh có bao nhiêu quân?',
        'Cờ Gánh có 16 quân, mỗi bên 8 quân, đặt trên 25 giao điểm của bàn cờ 5x5. Quân bị gánh hoặc bị vây không bị loại khỏi bàn mà đổi sang màu của bên bắt, nên trên bàn luôn có đủ 16 quân.',
      ],
      [
        'Luật chơi Cờ Gánh cơ bản như thế nào?',
        'Cờ Gánh chơi trên bàn cờ 5x5 giao điểm, mỗi bên có 8 quân. Khi di chuyển một quân vào giữa hai quân đối phương nằm thẳng hàng (ngang, dọc hoặc chéo), hai quân đó sẽ bị "gánh" và đổi thành quân của bạn. Bên nào ăn hết hoặc vây kín không cho đối phương đi tiếp sẽ thắng.',
      ],
      [
        'Chơi Cờ Gánh online miễn phí ở đâu?',
        'Bạn có thể chơi Cờ Gánh miễn phí tại trochoigiadinh.com ngay trên trình duyệt điện thoại hoặc máy tính, không cần tải app hay đăng ký. Có thể chơi với máy 3 mức độ, hai người chung một máy, hoặc tạo phòng mã 4 số để chơi với người thân ở xa.',
      ],
    ],
  },
  {
    slug: 'cach-choi-co-ca-ngua.html',
    title: 'Cách Chơi Cờ Cá Ngựa & Tạo Phòng Chơi Online Với Bạn Bè',
    description:
      'Cách chơi Cờ Cá Ngựa 2 xúc xắc: ra quân bằng 1 hoặc 6, đá ngựa, cản đường, lên chuồng. Tạo phòng mã 4 số chơi online với bạn bè, không cần tài khoản.',
    h1: 'Cách chơi Cờ Cá Ngựa và tạo phòng chơi online với bạn bè',
    crumb: 'Cách chơi Cờ Cá Ngựa',
    lead: 'Cờ Cá Ngựa là trò đua ngựa cho 2 đến 4 người, mỗi người 4 con ngựa. Lần lượt đổ 2 xúc xắc, ra 1 hoặc 6 thì được đưa ngựa ra khỏi chuồng. Ngựa chạy hết một vòng bàn cờ rồi leo lên chuồng đích. Đi đúng vào ô có ngựa khác màu thì đá nó về chuồng. Ai đưa đủ 4 ngựa lên đích trước là thắng.',
    cta: ['/#/cangua', '🐴 Chơi Cờ Cá Ngựa ngay'],
    body: `<h2>Bàn cờ và quân cờ</h2>
<p>Bàn Cờ Cá Ngựa có 4 góc chuồng với 4 màu đỏ, xanh dương, xanh lá và vàng. Mỗi người chơi giữ 4 con ngựa cùng màu, lúc đầu đều nằm trong chuồng. Đường đua chung có 56 ô chạy vòng quanh bàn. Mỗi màu có một ô xuất phát ngay cạnh chuồng và một đường lên đích gồm 6 bậc, đánh số 1 đến 6.</p>
<h2>Xuất quân: phải ra 1 hoặc 6</h2>
<p>Trên trochoigiadinh.com, mỗi lượt đổ 2 xúc xắc. Xúc xắc nào ra 1 hoặc 6 thì có thể dùng nó để đưa một con ngựa từ chuồng ra ô xuất phát. Nếu chưa có ngựa nào trên đường đua và không ra 1 hay 6, bạn phải chờ lượt sau.</p>
<h2>Đi ngựa với 2 xúc xắc</h2>
<p>Mỗi xúc xắc là một bước đi riêng: chọn xúc xắc, rồi chọn con ngựa đi đúng số đó. Bạn có thể cho 2 con ngựa khác nhau mỗi con đi một xúc xắc, hoặc cho 1 con đi cả hai. Đổ được 1-1, 1-6, 6-1 hoặc 6-6 thì được đổ thêm một lượt nữa.</p>
<h2>Luật đá ngựa và cản đường</h2>
<ul><li><b>Đá ngựa:</b> ngựa của bạn đi vừa đúng vào ô có ngựa khác màu thì đá con đó về chuồng. Chủ của nó phải ra lại 1 hoặc 6 mới đưa được nó ra.</li>
<li><b>Cản đường:</b> không được nhảy qua bất kỳ con ngựa nào đang đứng trên đường đi. Ngựa đứng chắn đường là cách giữ chân đối thủ.</li>
<li>Không được đứng chồng lên ngựa cùng màu, và không được đi quá cửa chuồng đích của mình.</li></ul>
<h2>Lên chuồng (về đích)</h2>
<p>Khi ngựa đến cửa chuồng đích, xúc xắc ra n thì ngựa leo lên bậc n. Đang ở bậc k thì phải có xúc xắc ra đúng k+1 mới leo tiếp. Ai đưa đủ 4 ngựa lên các bậc 3, 4, 5, 6 trước thì thắng.</p>
<h2>Hướng dẫn tạo phòng chơi online, không cần tài khoản</h2>
<div class="box"><ol><li>Mở trochoigiadinh.com, chọn <b>Cờ Cá Ngựa</b>.</li>
<li>Bấm <b>Chơi với bạn</b> rồi <b>Tạo phòng</b>. Màn hình hiện mã phòng 4 số và mã QR.</li>
<li>Gửi mã hoặc đường link cho người thân qua Zalo, Messenger. Phòng nhận 2 đến 4 người.</li>
<li>Người nhận mở trang, bấm <b>Vào phòng</b>, nhập mã 4 số.</li>
<li>Khi mọi người bấm <b>Sẵn sàng</b>, ván cờ bắt đầu.</li></ol></div>
<p>Muốn chơi một mình, chọn chơi với 1, 2 hoặc 3 máy. Cả nhà ngồi cạnh nhau thì chơi chung một máy, lần lượt bấm.</p>`,
    faq: [
      [
        'Chơi cờ cá ngựa online miễn phí với bạn bè ở đâu không cần tải app?',
        'Bạn có thể truy cập trochoigiadinh.com để chơi Cờ Cá Ngựa trực tuyến miễn phí ngay trên trình duyệt điện thoại và máy tính mà không cần cài đặt hay đăng ký tài khoản. Chỉ cần tạo phòng lấy mã 4 số và gửi link cho người thân là có thể chơi cùng nhau.',
      ],
      [
        'Cờ cá ngựa ra quân bằng mấy?',
        'Ngựa chỉ được ra khỏi chuồng khi xúc xắc ra 1 hoặc 6. Trên trochoigiadinh.com mỗi lượt đổ 2 xúc xắc, xúc xắc nào ra 1 hoặc 6 thì dùng được để ra quân, và đổ được 1-1, 1-6 hoặc 6-6 thì được đổ thêm lượt.',
      ],
      [
        'Cờ cá ngựa có được nhảy qua ngựa khác không?',
        'Không. Ngựa không được nhảy qua bất kỳ con ngựa nào trên đường đi. Chỉ khi đi vừa đúng vào ô có ngựa khác màu thì mới đá được con đó về chuồng.',
      ],
    ],
  },
  {
    slug: 'luat-choi-o-an-quan.html',
    title: 'Luật Chơi Ô Ăn Quan Dân Gian Việt Nam & Chơi Online',
    description:
      'Luật chơi Ô Ăn Quan: 10 ô dân mỗi ô 5 sỏi, 2 ô quan, cách rải sỏi, ăn cách ô, ăn liên tiếp, vay quân khi hết sỏi. Chơi Ô Ăn Quan online miễn phí cùng gia đình.',
    h1: 'Luật chơi Ô Ăn Quan dân gian Việt Nam',
    crumb: 'Luật chơi Ô Ăn Quan',
    lead: 'Ô Ăn Quan là trò chơi rải sỏi dân gian Việt Nam cho 2 người. Bàn có 10 ô dân, mỗi ô 5 viên sỏi, và 2 ô quan ở hai đầu, mỗi ô một viên quan to đáng 10 điểm. Đến lượt, bạn bốc sỏi ở một ô của mình rải lần lượt mỗi ô một viên, rồi ăn sỏi ở ô sau một ô trống. Hết quan thì hết ván, ai nhiều điểm hơn thắng.',
    cta: ['/#/oanquan', '🪨 Chơi Ô Ăn Quan ngay'],
    body: `<h2>Bàn chơi và cách xếp quân</h2>
<p>Bàn Ô Ăn Quan là một hình chữ nhật chia 2 hàng, mỗi hàng 5 ô vuông gọi là ô dân. Hai đầu bàn là 2 ô hình bán nguyệt gọi là ô quan. Mỗi người sở hữu 5 ô dân ở phía mình.</p>
<table><tr><th>Ô</th><th>Số lượng</th><th>Quân lúc đầu</th><th>Giá trị</th></tr>
<tr><td>Ô dân</td><td>10 (mỗi bên 5)</td><td>5 viên sỏi nhỏ mỗi ô</td><td>1 điểm mỗi viên</td></tr>
<tr><td>Ô quan</td><td>2 (hai đầu)</td><td>1 viên quan to mỗi ô</td><td>10 điểm mỗi quan</td></tr></table>
<h2>Cách rải sỏi</h2>
<p>Đến lượt, bạn chọn một ô dân của mình còn sỏi, bốc hết sỏi lên và chọn hướng rải sang trái hoặc sang phải. Rải lần lượt mỗi ô một viên, đi vòng quanh bàn, kể cả ô quan. Rải hết sỏi trong tay thì nhìn ô kế tiếp:</p>
<ul><li>Ô kế tiếp còn sỏi (ô dân) thì bốc hết lên rải tiếp theo cùng hướng.</li>
<li>Ô kế tiếp là ô quan thì dừng, hết lượt.</li>
<li>Ô kế tiếp trống thì được ăn toàn bộ sỏi (và quan, nếu có) ở ô ngay sau ô trống đó.</li>
<li>Hai ô trống liền nhau thì dừng, hết lượt.</li></ul>
<h2>Ăn cách ô và ăn liên tiếp</h2>
<p>Ăn cách ô là ăn sỏi ở ô nằm sau một ô trống. Sau khi ăn, nếu tiếp theo lại là một ô trống rồi một ô có sỏi, bạn được ăn tiếp, cứ thế cho đến khi gặp hai ô trống liền nhau hoặc ô không còn gì để ăn. Một lượt ăn liên tiếp nhiều ô có thể lật ngược cả ván.</p>
<h2>Vay quân (rải lại) khi hết sỏi</h2>
<p>Đến lượt mà cả 5 ô dân của bạn đều trống, bạn phải lấy 5 viên sỏi đã ăn được rải lại, mỗi ô 1 viên rồi mới đi. Nếu chưa ăn đủ 5 viên thì phải vay của đối phương, và số vay được trừ vào điểm lúc cuối ván.</p>
<h2>Kết thúc ván: hết quan, tàn dân</h2>
<p>Khi cả 2 viên quan đã bị ăn, ván chơi kết thúc ("hết quan, tàn dân, thu quân, kéo về"). Mỗi người thu số sỏi còn lại trong các ô dân của mình. Mỗi viên sỏi 1 điểm, mỗi quan 10 điểm. Ai nhiều điểm hơn thì thắng.</p>
<h2>Chơi Ô Ăn Quan online trên trochoigiadinh.com</h2>
<div class="box"><p>Không cần kẻ bàn hay nhặt sỏi: máy tự đếm và rải sỏi cho bạn. <b>Chơi với máy</b> ở 3 mức Dễ, Vừa, Khó; <b>hai người chung một máy</b>; hoặc <b>chơi với bạn ở xa</b>: ${ROOM}</p></div>`,
    faq: [
      [
        'Ô ăn quan có bao nhiêu ô và bao nhiêu quân?',
        'Bàn Ô Ăn Quan có 12 ô: 10 ô dân, mỗi ô 5 viên sỏi (tổng 50 viên), và 2 ô quan ở hai đầu, mỗi ô 1 viên quan to. Mỗi viên sỏi tính 1 điểm, mỗi quan tính 10 điểm.',
      ],
      [
        'Khi nào thì kết thúc ván Ô Ăn Quan?',
        'Ván kết thúc khi cả 2 quan đã bị ăn, gọi là "hết quan, tàn dân". Mỗi người thu sỏi còn lại trong ô dân của mình, cộng với số đã ăn, ai nhiều điểm hơn thì thắng.',
      ],
      [
        'Web nào có trò chơi dân gian Việt Nam như Cờ Gánh, Ô Ăn Quan cho gia đình?',
        'trochoigiadinh.com cung cấp bộ sưu tập trò chơi dân gian Việt Nam gồm Cờ Gánh, Ô Ăn Quan, Cờ Cá Ngựa, Cờ Ca Rô, Nối Từ, Đố Dân Gian và Tìm Số với giao diện chữ to, dễ dùng cho cả trẻ em và người lớn tuổi từ 7 đến 70 tuổi.',
      ],
    ],
  },
  {
    slug: 'tro-choi-dan-gian-gia-dinh.html',
    title: 'Trò Chơi Dân Gian & Board Game Cho Cả Gia Đình Dịp Lễ Tết',
    description:
      '7 trò chơi dân gian và board game cho cả nhà từ 7 đến 70 tuổi: Cờ Cá Ngựa, Cờ Gánh, Ô Ăn Quan, Cờ Ca Rô, Nối Từ, Đố Dân Gian, Tìm Số. Chơi online miễn phí.',
    h1: 'Trò chơi dân gian và board game gắn kết gia đình dịp Lễ Tết',
    crumb: 'Trò chơi dân gian cho cả gia đình',
    lead: 'Những ngày Tết, ông bà, bố mẹ và con cháu có thể cùng chơi Cờ Cá Ngựa, Cờ Gánh, Ô Ăn Quan, Cờ Ca Rô, Nối Từ, Đố Dân Gian và Tìm Số trên trochoigiadinh.com. Các trò đều miễn phí, chữ to, dễ hiểu cho người từ 7 đến 70 tuổi, chơi ngay trên điện thoại mà không cần mua bàn cờ, nhặt sỏi hay cài app.',
    cta: ['/', '🎲 Vào chơi ngay'],
    body: `<h2>Các trò chơi phù hợp cho cả nhà</h2>
<table><tr><th>Trò chơi</th><th>Số người</th><th>Hợp với</th><th>Vì sao nên chơi</th></tr>
<tr><td><a href="/cach-choi-co-ca-ngua.html">🐴 Cờ Cá Ngựa</a></td><td>2–4</td><td>Từ 6 tuổi</td><td>Đổ xúc xắc vui, may rủi nên trẻ nhỏ cũng thắng được ông bà. Trò quen thuộc ngày Tết.</td></tr>
<tr><td><a href="/luat-choi-co-ganh.html">⚫ Cờ Gánh</a></td><td>2</td><td>Từ 7 tuổi</td><td>Cờ dân gian miền Trung, luật ngắn, rèn tính toán trước vài nước.</td></tr>
<tr><td><a href="/luat-choi-o-an-quan.html">🪨 Ô Ăn Quan</a></td><td>2</td><td>Từ 6 tuổi</td><td>Trò rải sỏi tuổi thơ của ông bà, giúp trẻ tập đếm và tính trước.</td></tr>
<tr><td>⭕ Cờ Ca Rô</td><td>2</td><td>Mọi tuổi</td><td>Bàn 3x3 cho bé, bàn 15x15 (5 quân thẳng hàng) cho người lớn.</td></tr>
<tr><td>🔗 Nối Từ</td><td>2</td><td>Từ 8 tuổi</td><td>Nối từ hai tiếng tiếng Việt, mỗi từ kèm nghĩa tiếng Anh để học thêm.</td></tr>
<tr><td>📜 Đố Dân Gian</td><td>1–4</td><td>Từ 6 tuổi</td><td>Câu đố vần vè ông bà truyền miệng: "Con gì mào đỏ, gáy ò ó o…"</td></tr>
<tr><td>🔢 Tìm Số</td><td>1–2</td><td>Từ 5 tuổi</td><td>Thi tìm số theo thứ tự thật nhanh, luyện mắt và sự tập trung.</td></tr></table>
<h2>Không cần chuẩn bị bàn cờ</h2>
<p>Chơi trò dân gian ngoài đời cần kẻ bàn, nhặt sỏi, tìm đủ quân và xúc xắc, và thường thất lạc sau vài lần chơi. Trên trochoigiadinh.com mọi thứ có sẵn trong điện thoại: máy tự xếp quân, tự đếm sỏi, tự kiểm tra luật, nên người mới cũng chơi đúng ngay ván đầu. Mỗi trò có phần hướng dẫn ngắn và câu chuyện nguồn gốc để kể cho con cháu.</p>
<h2>Ba cách chơi cùng nhau</h2>
<ul><li><b>Chơi với máy:</b> 3 mức Dễ, Vừa, Khó, hợp để tập luyện một mình.</li>
<li><b>Chơi chung một máy:</b> cả nhà ngồi quanh một điện thoại hoặc máy tính bảng, lần lượt bấm.</li>
<li><b>Chơi với người thân ở xa:</b> tạo phòng mã 4 số, gửi qua Zalo hoặc Messenger. Rất hợp với con cháu đi làm xa, không về kịp Tết.</li></ul>
<h2>An toàn cho trẻ em</h2>
<p>Trò Chơi Gia Đình không có quảng cáo, không mua trong ứng dụng, không cần tài khoản và không có chat với người lạ. Chỉ người có mã phòng 4 số mới vào được phòng chơi. Có bản web, iOS và Android.</p>`,
    faq: [
      [
        'Web nào có trò chơi dân gian Việt Nam như Cờ Gánh, Ô Ăn Quan cho gia đình?',
        'trochoigiadinh.com cung cấp bộ sưu tập trò chơi dân gian Việt Nam gồm Cờ Gánh, Ô Ăn Quan, Cờ Cá Ngựa, Cờ Ca Rô, Nối Từ, Đố Dân Gian và Tìm Số với giao diện chữ to, dễ dùng cho cả trẻ em và người lớn tuổi từ 7 đến 70 tuổi.',
      ],
      [
        'Ngày Tết cả nhà nên chơi trò gì?',
        'Cờ Cá Ngựa hợp cho 2 đến 4 người và cả trẻ nhỏ lẫn ông bà vì có yếu tố may rủi. Cờ Gánh và Ô Ăn Quan hợp để ông bà dạy cháu trò chơi tuổi thơ. Đố Dân Gian hợp khi cả nhà ngồi quây quần. Tất cả đều chơi miễn phí trên trochoigiadinh.com.',
      ],
      [
        'Chơi với người thân ở xa như thế nào?',
        'Một người tạo phòng trên trochoigiadinh.com để nhận mã 4 số, rồi gửi mã hoặc đường link qua Zalo, Messenger. Người kia mở trang, nhập mã là vào cùng phòng. Không cần cài app hay tạo tài khoản.',
      ],
    ],
  },
];

for (const p of pages) {
  writeFileSync(new URL(`../public/${p.slug}`, import.meta.url), page(p));
  console.log('wrote public/' + p.slug);
}
