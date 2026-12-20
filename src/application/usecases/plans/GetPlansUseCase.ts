import type { Plan } from "@/src/domain/entities/Plan";
import type { IPlanRepository } from "@/src/domain/repositories/IPlanRepository";

export class GetPlansUseCase {
  constructor(private readonly planRepository: IPlanRepository) {}

  async execute(): Promise<Plan[]> {
    const plans = await this.planRepository.getActivePlans();
    return [...plans].sort((a, b) => a.sortOrder - b.sortOrder);
  }
}
