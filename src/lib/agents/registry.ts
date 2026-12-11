import "server-only";
/**
 * Loads every Agent Kit agent so their approval actions are registered (registerAction) before an approval
 * decision is applied. Add new agents here.
 */
import "@/lib/solutions/collections/agent";

export { actionPerformer, actionRejectedHandler } from "./kit";
