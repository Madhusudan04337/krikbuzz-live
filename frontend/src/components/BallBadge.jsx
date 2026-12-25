import { getDeliveryDisplay } from '../utils/delivery';

export default function BallBadge({ ball }) {
  const { label, type, description } =
    getDeliveryDisplay(ball);

  return (
    <span
      className={`ball-badge ball-${type}`}
      title={description}
      aria-label={description}
    >
      {label}
    </span>
  );
}