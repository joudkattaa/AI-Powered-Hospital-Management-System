export const target = {
  project: 'hospital-management', projectId: 'mute-glitter-75249598',
  organizationId: 'org-crimson-butterfly-50005228', branch: 'production',
  branchId: 'br-round-cloud-bhzdddak',
  database: 'hospital_db', postgres: 16, region: 'eu-central-1',
};

export const migrationFiles = [
  'deployment/neon/000_base.sql', 'migrations/001_security.sql',
  'migrations/002_reliability.sql', 'migrations/003_demo.sql', 'deployment/neon/004_compatibility.sql',
];
export const seedFile = 'deployment/neon/005_synthetic_seed.sql';
export const runtimeGrantsFile = 'deployment/neon/006_runtime_grants.sql';
