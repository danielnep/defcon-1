export const JOYSTICK_SIZE = 64;
export const JOYSTICK_RADIUS = 22;
export const JOYSTICK_DEADZONE = 3;

export function joystickVector(dx, dy) {
  const length = Math.hypot(dx, dy);
  if (length <= JOYSTICK_DEADZONE) return { x: 0, y: 0, dx, dy };
  const travel = Math.min(length, JOYSTICK_RADIUS);
  const strength = (travel - JOYSTICK_DEADZONE) / (JOYSTICK_RADIUS - JOYSTICK_DEADZONE);
  return {
    x: dx / length * strength,
    y: dy / length * strength,
    dx: dx / length * travel,
    dy: dy / length * travel
  };
}
