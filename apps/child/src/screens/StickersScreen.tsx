import type { StickerPage } from "../collections";
import { Art } from "../components/Art";
import { HubNotice } from "../components/HubScreen";
import "./stickers.css";

/** The sticker album: one page per roadmap, a die-cut sticker per finished station, silhouettes for the rest. */
export function StickersScreen({ pages }: { pages: StickerPage[] }) {
  const total = pages.reduce((sum, page) => sum + page.stickers.length, 0);
  const earned = pages.reduce((sum, page) => sum + page.earned, 0);
  if (total === 0) {
    return <HubNotice art="ui-stickers" text="ستظهر ملصقاتك هنا عندما تبدأ رحلتك" />;
  }
  return (
    <div className="album">
      <p className="album-summary">
        <Art name="ui-stickers" />
        <span>
          جمعت <strong>{earned}</strong> من {total}
        </span>
      </p>
      {pages.map((page) => (
        <section key={page.roadmap.id} className="album-page" aria-label={page.roadmap.name}>
          <h2 className="album-title">
            <span className="album-title-name">{page.roadmap.name}</span>
            <span className="album-count">
              {page.earned}/{page.stickers.length}
            </span>
          </h2>
          <ul className="album-grid">
            {page.stickers.map((sticker, index) => (
              <li
                key={sticker.stage.id}
                className={sticker.earned ? "sticker is-earned" : "sticker"}
                style={{ animationDelay: `${Math.min(index, 10) * 45}ms` }}
              >
                <span className="sticker-art">
                  <Art name={sticker.art} />
                </span>
                <span className="sticker-name">{sticker.stage.name}</span>
                <span className="visually-hidden">{sticker.earned ? "حصلت عليه" : "أكمل المحطة لتحصل عليه"}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
