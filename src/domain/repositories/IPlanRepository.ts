import type { Plan } from "../entities/Plan";

export interface IPlanRepository {
  getActivePlans(): Promise<Plan[]>;
}
