export default function Loader({ label = 'Loading...' }) {
  return (
    <div className="loader-wrap">
      <img className="loader-mark" src="/brand-mark.svg" alt="" width="46" height="46" />
      <p className="small muted">{label}</p>
    </div>
  );
}
