import type { DatabaseIntegrationSettings, DatabaseIntegrationSave, DatabaseIntegrationDetail, DatabaseIntegrationTestResult, DatabaseIntegrationTable } from "../../shared/v2/database-integrations";
import { ApiError, type UserInfo } from "../../domain/v2/contracts";
import type { LogServiceStatus, DeliveryProgress } from "../../shared/v2/log-service";
import { PeerConfigurationUseCases, type PeerConfigurationPort } from "./peer-configuration";

/** Select only status and operator control methods from the private service adapter. */
export interface LogServicePort extends PeerConfigurationPort {
  activate(id: string, revisionId: string, actorId: string): Promise<{ scheduled: boolean }>;
  disable(id: string, actorId: string): Promise<{ disabled: boolean }>;
  retry(id: string, actorId: string): Promise<{ scheduled: boolean }>;
  deliveries(): Promise<DeliveryProgress>;
  tables(): Promise<DatabaseIntegrationTable[]>;
  database(id: string): Promise<DatabaseIntegrationDetail>;
  testDatabase(input: DatabaseIntegrationSettings, actorId: string): Promise<DatabaseIntegrationTestResult>;
  saveDatabase(input: DatabaseIntegrationSave, actorId: string): Promise<DatabaseIntegrationDetail>;
  status(): Promise<LogServiceStatus>;
  setEnabled(enabled: boolean, actorId: string): Promise<LogServiceStatus>;
}

/** Authorize service configuration independently of its transport and database. */
export class LogServiceUseCases {
  readonly peers: PeerConfigurationUseCases;
  /** Receive the private service boundary from the composition root. */
  constructor(private readonly service: LogServicePort) { this.peers = new PeerConfigurationUseCases(service); }

  /** Read sanitized configuration and process liveness for a super administrator. */
  status(user: UserInfo): Promise<LogServiceStatus> {
    this.authorize(user);
    return this.service.status();
  }

  /** Persist the desired control with the verified operator's identity. */
  setEnabled(enabled: boolean, user: UserInfo): Promise<LogServiceStatus> {
    this.authorize(user);
    return this.service.setEnabled(enabled, user.id);
  }

  /** Read the supported source catalog for the table selector. */
  tables(user: UserInfo) { this.authorize(user); return this.service.tables(); }

  /** Read one current revision without returning a saved password. */
  database(id: string, user: UserInfo) { this.authorize(user); return this.service.database(id); }

  /** Verify the submitted connection and selections before permitting a save. */
  testDatabase(input: DatabaseIntegrationSettings, user: UserInfo) { this.authorize(user); return this.service.testDatabase(input, user.id); }

  /** Consume the verification proof while creating a new immutable revision. */
  saveDatabase(input: DatabaseIntegrationSave, user: UserInfo) { this.authorize(user); return this.service.saveDatabase(input, user.id); }

  /** Schedule initialization for the exact revision confirmed by the administrator. */
  activate(id: string, revision: string, user: UserInfo) { this.authorize(user); return this.service.activate(id, revision, user.id); }
  /** Stop new destination routing while preserving captured obligations. */
  disable(id: string, user: UserInfo) { this.authorize(user); return this.service.disable(id, user.id); }
  /** Start a new transaction retry cycle after repairing the destination. */
  retry(id: string, user: UserInfo) { this.authorize(user); return this.service.retry(id, user.id); }
  /** Read failure and progress metadata without captured row values. */
  deliveries(user: UserInfo) { this.authorize(user); return this.service.deliveries(); }

  /** Restrict configuration until the detailed permission matrix is defined. */
  private authorize(user: UserInfo): void {
    if (user.roles_info.level !== 1)
      throw new ApiError(403, "ADMIN_REQUIRED", "Super administrator required");
  }
}
