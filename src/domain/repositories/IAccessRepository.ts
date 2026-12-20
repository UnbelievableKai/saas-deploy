import type { ViewerSubscription } from "../entities/AccessControl";

export interface IAccessRepository {
  getViewerSubscription(): Promise<ViewerSubscription>;
}
