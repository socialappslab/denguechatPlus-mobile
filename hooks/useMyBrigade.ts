import { useStore } from "@/hooks/useStore";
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
  if (typeof team !== "object" || !("wedge_id" in team)) return null;

  const houseBlock = profile?.houseBlock;
  const houseBlockType =
    typeof houseBlock === "object" && "type" in houseBlock
      ? houseBlock.type
      : undefined;

  return {
    teamId: team.id,
    teamName: team.name,
    sectorId: team.sector_id,
    sectorName: team.sector_name,
    wedgeId: team.wedge_id,
    wedgeName: team.wedge_name,
    houseBlock:
      typeof houseBlock === "object"
        ? {
            id: houseBlock.id,
            name: houseBlock.name,
            type: isHouseBlockType(houseBlockType) ? houseBlockType : undefined,
          }
        : null,
  };
}
