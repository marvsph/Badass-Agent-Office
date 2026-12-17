// A decorative routine only. This actor never becomes an observed session.
// The seat anchor is the hidden foot position under the desktop. Keeping the
// same anchor for a standing actor prevents his head from jumping on departure.
const seat = { x: 890, y: 530 }, lookout = { x: 1060, y: 250 }, shelf = { x: 420, y: 250 }, rug = { x: 650, y: 780 };
// Room units per second: the same brisk body-relative pace as floor workers.
export const BOSS_SPEED = 230;
const LOOP = 110000;
// He slips sideways behind the desk, clear of the chair, before walking away.
const besideChair = { x: 1060, y: 530 }, aisle = { x: 450, y: 250 }, corner = { x: 450, y: 780 };
const walk = (...points) => {
  const lengths = points.slice(1).map((point, i) => Math.hypot(point.x - points[i].x, point.y - points[i].y));
  const total = lengths.reduce((sum, value) => sum + value, 0);
  return { duration: total / BOSS_SPEED * 1000, pose(elapsed) {
    const distance = Math.min(total, elapsed / 1000 * BOSS_SPEED);
    let remaining = distance, i = 0;
    while (i < lengths.length - 1 && remaining > lengths[i]) remaining -= lengths[i++];
    const a = points[i], b = points[i + 1], t = remaining / lengths[i];
    return { mode: 'walking', activity: 'Making the rounds', x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, direction: Math.abs(b.x-a.x)>Math.abs(b.y-a.y)?b.x>a.x?'right':'left':b.y>a.y?'front':'back', distance };
  } };
};
const pause = (duration, pose) => ({ duration, pose: () => pose });
const stand = (duration, place, activity, direction, extra = {}) => pause(duration, { mode: 'standing', activity, ...extra, ...place, direction });
const routine = [
  null,
  pause(15000, { ...seat, mode: 'seated', activity: 'Reading reports', frame: 6 }),
  walk(seat, besideChair, lookout),
  stand(14000, lookout, 'Cigar break', 'front', { cigar: true }),
  walk(lookout, shelf),
  stand(11000, shelf, 'At the reference shelf', 'left'),
  walk(shelf, aisle, corner, rug),
  stand(10000, rug, 'Surveying the office', 'front'),
  walk(rug, corner, aisle, lookout, besideChair, seat),
];
// Writing fills whatever the rest of the routine leaves in the loop.
routine[0] = pause(LOOP - routine.slice(1).reduce((sum, step) => sum + step.duration, 0), { ...seat, mode: 'seated', activity: 'Writing reports', frame: 3 });

export function bossAnimation(time = 0, reduced = false) {
  let t = reduced ? 0 : Math.max(0, time) % LOOP;
  for (const step of routine) { if (t < step.duration) return { ...step.pose(t) }; t -= step.duration; }
  return { ...routine[0].pose(0) };
}
