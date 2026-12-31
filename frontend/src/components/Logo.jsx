import { BookMark } from './BookMark.jsx';
export { BookMark };

/**
 * The lockup, in one place, on every page. Assembled from the user's own exported
 * files and nothing else:
 *  - /header-mark.png     the frame header's own mark: purple book over the navy brackets
 *  - /eduquest-lockup.svg EDUQUEST.svg, the outlined caps wordmark
 * Sizes come from the Figma frame (mark 62x61, wordmark 254x29 at 1920 export width,
 * i.e. 46x46 and 190x22 at 1440).
 */
function Masked({ src, height, ratio, color }) {
  const width = height * ratio;
  return (
    <span
      style={{
        display: 'block', width, height, background: color,
        WebkitMaskImage: `url(${src})`, maskImage: `url(${src})`,
        WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
        WebkitMaskSize: 'contain', maskSize: 'contain',
        WebkitMaskPosition: 'left center', maskPosition: 'left center'
      }}
    />
  );
}

/**
 * The lockup, in one place, on every page, from the user's own exported files:
 *   /header-mark.png     the frame header's own mark (book over navy brackets), lifted from the frame raster
 *   /eduquest-lockup.svg EDUQUEST.svg - the caps wordmark
 * Geometry never changes. `tone="pale"` only re-inks the same vectors for the dark
 * art panel, which is how the frame shows it there; everywhere else it is the purple
 * artwork exactly as exported.
 */
export default function Logo({ width = 190, className = '', tone = 'purple' }) {
  const markSize = width * 0.251;
  const wordH = width * 0.1176;
  const gap = width * 0.0655;
  const pale = tone === 'pale';
  const color = '#c9a9dd';
  return (
    <span className={"logo " + className} style={{ display: 'inline-flex', alignItems: 'center', gap }}>
      {pale
        ? <Masked src="/header-mark.png" height={markSize} ratio={464 / 466} color={color} />
        : <img src="/header-mark.png" alt="" style={{ height: markSize, width: 'auto', display: 'block' }} />}
      {pale
        ? <Masked src="/eduquest-lockup.svg" height={wordH} ratio={856 / 102} color={color} />
        : <img src="/eduquest-lockup.svg" alt="EDUQUEST" style={{ height: wordH, width: 'auto', display: 'block' }} />}
    </span>
  );
}

export function Logotype({ width = 200, color = '#876A9A' }) {
  const h = (width * 84) / 521;
  return (
    <svg width={width} height={h} viewBox="0 0 521 84" fill="none" role="img" aria-label="eduQuest">
      <path d="M23.932 74.0454C18.3411 74.0454 13.7047 72.9772 10.0229 70.8408C6.34109 68.6817 3.75018 65.5908 2.25018 61.5681C0.750178 57.5226 0.47745 52.6817 1.432 47.0454C2.34109 41.6363 4.21609 36.909 7.057 32.8635C9.92063 28.8181 13.5229 25.6704 17.8638 23.4204C22.2275 21.1704 27.1138 20.0454 32.5229 20.0454C36.4775 20.0454 39.9434 20.659 42.9206 21.8863C45.9206 23.1135 48.3638 24.8976 50.2502 27.2385C52.1365 29.5795 53.4093 32.409 54.0684 35.7272C54.7502 39.0226 54.7502 42.7499 54.0684 46.909L53.3865 51.2726H6.61381L8.25018 40.909H37.7047C37.932 39.409 37.7843 38.0908 37.2615 36.9545C36.7615 35.7954 35.9547 34.8976 34.8411 34.2613C33.7502 33.6022 32.432 33.2726 30.8865 33.2726C29.3411 33.2726 27.8865 33.6022 26.5229 34.2613C25.182 34.9204 24.0343 35.8408 23.0797 37.0226C22.1479 38.2045 21.5229 39.5908 21.2047 41.1817L19.1593 52.0908C18.8865 53.7726 18.9888 55.2726 19.4661 56.5908C19.9434 57.909 20.7729 58.9431 21.9547 59.6931C23.1365 60.4431 24.6593 60.8181 26.5229 60.8181C27.7956 60.8181 29.0002 60.6476 30.1365 60.3067C31.2956 59.9431 32.3184 59.4204 33.2047 58.7385C34.1138 58.034 34.8411 57.1817 35.3865 56.1817H52.5684C51.3411 59.8181 49.3979 62.9772 46.7388 65.659C44.1025 68.3181 40.8525 70.3863 36.9888 71.8635C33.1479 73.3181 28.7956 74.0454 23.932 74.0454Z" fill={color} />
    </svg>
  );
}
