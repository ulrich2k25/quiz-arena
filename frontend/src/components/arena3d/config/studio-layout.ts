export type Position3D = [
  number,
  number,
  number,
];

export interface PlayerSlot {
  index: number;
  angle: number;
  deskPosition: Position3D;
  avatarPosition: Position3D;
  cameraPosition: Position3D;
  cameraTarget: Position3D;
  focusPosition: Position3D;
  focusTarget: Position3D;
  rotation: number;
}

export const STUDIO_LAYOUT = {
  minPlayers: 1,
  maxPlayers: 8,

  stageRadius: 11,

  deskRadius: 7.8,

  floorHeight: 0.18,

  avatarOffset: 0.85,

  cameraHeight: 2.05,

  screenPosition: [
    0,
    5.1,
    -11.5,
  ] as Position3D,
} as const;

export function getPlayerSlots(
  playerCount: number,
): PlayerSlot[] {
  if (
    !Number.isInteger(playerCount) ||
    playerCount < STUDIO_LAYOUT.minPlayers ||
    playerCount > STUDIO_LAYOUT.maxPlayers
  ) {
    throw new RangeError(
      'Player count must be between 1 and 8.',
    );
  }

  const radius = STUDIO_LAYOUT.deskRadius;

  const arc = Math.min(
    Math.PI * 0.85,
    (playerCount - 1) * Math.PI / 7,
  );

  return Array.from(
    { length: playerCount },
    (_, index) => {
      const angle =
        playerCount === 1
          ? 0
          : -arc / 2 +
            index * arc / (playerCount - 1);

      const sin = Math.sin(angle);
      const cos = Math.cos(angle);

      const x = sin * radius;
      const z = -cos * radius;

      const avatarRadius =
        radius + STUDIO_LAYOUT.avatarOffset;

      return {
        index,
        angle,

        deskPosition: [
          x,
          STUDIO_LAYOUT.floorHeight,
          z,
        ],

        avatarPosition: [
          sin * avatarRadius,
          STUDIO_LAYOUT.floorHeight,
          -cos * avatarRadius,
        ],

        rotation: -angle,

        cameraPosition: [
          sin * (radius + 0.95),
          STUDIO_LAYOUT.cameraHeight,
          -cos * (radius + 0.95),
        ],

        cameraTarget: [
          sin * 1.5,
          1.65,
          -cos * 1.5,
        ],

        focusPosition: [
          sin * (radius - 3.5),
          2.7,
          -cos * (radius - 3.5),
        ],

        focusTarget: [
          x,
          1.65,
          z,
        ],
      };
    },
  );
}

export function getPlayerSlot(
  playerCount: number,
  playerIndex: number,
): PlayerSlot {
  const slots = getPlayerSlots(playerCount);

  if (
    !Number.isInteger(playerIndex) ||
    playerIndex < 0 ||
    playerIndex >= slots.length
  ) {
    throw new RangeError(
      'Invalid player index.',
    );
  }

  return slots[playerIndex];
}
