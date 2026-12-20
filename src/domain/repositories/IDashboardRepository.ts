import type { DashboardData } from "../entities/Dashboard";

export interface IDashboardRepository {
  getDashboardData(): Promise<DashboardData>;
}
