import {
  evaluatePrivateAccess,
  type AccessDecision,
} from "@/src/domain/entities/AccessControl";
import type { IAccessRepository } from "@/src/domain/repositories/IAccessRepository";

export class CheckPaidAccessUseCase {
  constructor(private readonly accessRepository: IAccessRepository) {}

  async execute(): Promise<AccessDecision> {
    const viewer = await this.accessRepository.getViewerSubscription();
    return evaluatePrivateAccess(viewer.userId, viewer.subscription);
  }
}
