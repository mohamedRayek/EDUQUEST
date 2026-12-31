import { IconStar } from './Icons.jsx';

export default function Stars({ value = 0, size = 15 }) {
  const rating = Math.round(Number(value) || 0);
  return (
    <span className="stars" title={`${(Number(value) || 0).toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <IconStar key={i} filled={i <= rating} style={{ width: size, height: size }} />
      ))}
    </span>
  );
}
