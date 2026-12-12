"use client";

import * as React from "react";
import { BarChart3, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function MaterialsDashboardTabs({
  initialTab,
  actionableCount,
  controlTower,
  analytics,
}: {
  initialTab: "overview" | "analytics";
  actionableCount: number;
  controlTower: React.ReactNode;
  analytics: React.ReactNode | null;
}) {
  const [tab, setTab] = React.useState<"overview" | "analytics">(initialTab);

  if (!analytics) {
    return <>{controlTower}</>;
  }

  return (
    <Tabs value={tab} onValueChange={(v) => setTab(v as "overview" | "analytics")}>
      <TabsList aria-label="มุมมองภาพรวมคลังวัสดุ">
        <TabsTrigger value="overview" className="gap-2">
          <ShieldAlert className="size-4" aria-hidden="true" />
          <span>คิวงานและสถานะคลัง</span>
          {actionableCount > 0 && (
            <Badge variant="warning" className="ml-1">
              {actionableCount}
            </Badge>
          )}
        </TabsTrigger>
        <TabsTrigger value="analytics" className="gap-2">
          <BarChart3 className="size-4" aria-hidden="true" />
          <span>สถิติรับเข้า–จ่ายออก</span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="mt-5">
        {controlTower}
      </TabsContent>

      <TabsContent value="analytics" className="mt-5">
        {analytics}
      </TabsContent>
    </Tabs>
  );
}
