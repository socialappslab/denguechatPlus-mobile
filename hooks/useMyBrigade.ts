import { useStore } from "@/hooks/useStore";
import { Team } from "@/schema";
import { HouseBlockType } from "@/types";

export interface MyBrigade {
  teamId: number;
  teamName: string;
  sectorId?: number;
  sectorName?: string;
  wedgeId?: number;
  wedgeName?: string;
  houseBlock: { id: number; name: string; type?: HouseBlockType } | null;
}

function isHouseBlockType(value: unknown): value is HouseBlockType {
  return Object.values<unknown>(HouseBlockType).includes(value);
}

// The signed-in brigadista's team and house block, as `users/me` nests them.
export function useMyBrigade(): MyBrigade | null {
  const profile = useStore((state) => state.userProfile?.userProfile);
  const team = profile?.team;
  // `users/me` sends null rather than omitting a missing team or house block.
  if (!team || typeof team !== "object") return null;
  const details: Partial<Team> = team;

  const houseBlock = profile?.houseBlock;
  const houseBlockType =
    houseBlock && typeof houseBlock === "object" && "type" in houseBlock
      ? houseBlock.type
      : undefined;

  return {
    teamId: team.id,
    teamName: team.name,
    sectorId: details.sector_id,
    sectorName: details.sector_name,
    wedgeId: details.wedge_id,
    wedgeName: details.wedge_name,
    houseBlock:
      houseBlock && typeof houseBlock === "object"
        ? {
            id: houseBlock.id,
            name: houseBlock.name,
            type: isHouseBlockType(houseBlockType) ? houseBlockType : undefined,
          }
        : null,
  };
}
