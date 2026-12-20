import type { DashboardData } from "@/src/domain/entities/Dashboard";
import type { IDashboardRepository } from "@/src/domain/repositories/IDashboardRepository";

export class GetDashboardDataUseCase {
  constructor(private readonly dashboardRepository: IDashboardRepository) {}

  async execute(): Promise<DashboardData> {
    return this.dashboardRepository.getDashboardData();
  }
}
