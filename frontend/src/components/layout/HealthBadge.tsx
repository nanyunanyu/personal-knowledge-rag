import { useQuery } from "@tanstack/react-query";

import { getHealth } from "../../api/client";
import type { HealthCopy } from "../../uiCopy";

export function HealthBadge({ copy }: { copy: HealthCopy }) {
  const { data, isError, isLoading } = useQuery({
    queryKey: ["health"],
    queryFn: getHealth,
    retry: 1
  });

  if (isLoading) {
    return <span className="status-badge pending">{copy.checking}</span>;
  }

  if (isError || data?.status !== "ok") {
    return <span className="status-badge offline">{copy.offline}</span>;
  }

  return <span className="status-badge online">{copy.online}</span>;
}
