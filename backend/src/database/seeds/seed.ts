import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';
dotenv.config();

import { Landlord, SubscriptionPlan } from '../../entities/landlord.entity';
import { Property, PropertyType } from '../../entities/property.entity';
import { Unit, UnitStatus } from '../../entities/unit.entity';
import { Tenant } from '../../entities/tenant.entity';
import { Lease, LeaseStatus } from '../../entities/lease.entity';
import { Payment, PaymentStatus, PaymentMethod } from '../../entities/payment.entity';
import { MaintenanceRequest, MaintenanceCategory, MaintenancePriority, MaintenanceStatus } from '../../entities/maintenance-request.entity';
import { Notification } from '../../entities/notification.entity';
import { Reminder } from '../../entities/reminder.entity';
import { Document } from '../../entities/document.entity';
import { Staff } from '../../entities/staff.entity';

const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL || 'postgresql://rentflow:rentflow_pass@localhost:5432/rentflow_db',
  entities: [Landlord, Staff, Property, Unit, Tenant, Lease, Payment, MaintenanceRequest, Document, Reminder, Notification],
  synchronize: true,
});

async function seed() {
  await AppDataSource.initialize();
  console.log('Seeding database...');

  const landlordRepo = AppDataSource.getRepository(Landlord);
  const propertyRepo = AppDataSource.getRepository(Property);
  const unitRepo = AppDataSource.getRepository(Unit);
  const tenantRepo = AppDataSource.getRepository(Tenant);
  const leaseRepo = AppDataSource.getRepository(Lease);
  const paymentRepo = AppDataSource.getRepository(Payment);
  const maintenanceRepo = AppDataSource.getRepository(MaintenanceRequest);

  // Clean up
  await maintenanceRepo.createQueryBuilder().delete().execute();
  await paymentRepo.createQueryBuilder().delete().execute();
  await leaseRepo.createQueryBuilder().delete().execute();
  await tenantRepo.createQueryBuilder().delete().execute();
  await unitRepo.createQueryBuilder().delete().execute();
  await propertyRepo.createQueryBuilder().delete().execute();
  await landlordRepo.createQueryBuilder().delete().execute();

  // Landlord
  const passwordHash = await bcrypt.hash('Demo1234!', 12);
  const landlord = await landlordRepo.save(
    landlordRepo.create({
      email: 'demo@rentflow.app',
      password_hash: passwordHash,
      full_name: 'Alex Demo',
      company_name: 'Demo Properties Inc.',
      phone: '+1-514-555-0001',
      subscription_plan: SubscriptionPlan.PRO,
    }),
  );
  console.log('Landlord created:', landlord.email);

  // Properties
  const propertyData = [
    {
      name: 'Maple Apartments',
      address: '123 Maple Street',
      city: 'Montreal',
      country: 'Canada',
      postal_code: 'H2X 1Y4',
      property_type: PropertyType.APARTMENT_BUILDING,
      total_units: 3,
      description: 'Modern apartments in downtown Montreal.',
    },
    {
      name: 'Oak House',
      address: '456 Oak Avenue',
      city: 'Montreal',
      country: 'Canada',
      postal_code: 'H3G 2K7',
      property_type: PropertyType.HOUSE,
      total_units: 3,
      description: 'Charming house in Westmount.',
    },
    {
      name: 'Pine Condos',
      address: '789 Pine Boulevard',
      city: 'Laval',
      country: 'Canada',
      postal_code: 'H7E 3M2',
      property_type: PropertyType.CONDO,
      total_units: 3,
      description: 'Contemporary condos in Laval.',
    },
  ];

  const properties = [];
  for (const pd of propertyData) {
    const p = await propertyRepo.save(propertyRepo.create({ ...pd, landlord_id: landlord.id }));
    properties.push(p);
  }
  console.log('Properties created:', properties.length);

  // Units (3 per property)
  const unitTemplates = [
    { unit_number: '101', bedrooms: 1, bathrooms: 1, base_rent: '1200.00', floor: 1 },
    { unit_number: '201', bedrooms: 2, bathrooms: 1, base_rent: '1600.00', floor: 2 },
    { unit_number: '301', bedrooms: 3, bathrooms: 2, base_rent: '2100.00', floor: 3 },
  ];

  const allUnits: Unit[][] = [];
  for (const property of properties) {
    const units: Unit[] = [];
    for (const ut of unitTemplates) {
      const u = await unitRepo.save(unitRepo.create({ ...ut, property_id: property.id }));
      units.push(u);
    }
    allUnits.push(units);
  }
  console.log('Units created');

  // Tenants
  const tenantHash = await bcrypt.hash('Tenant1234!', 12);
  const tenantData = [
    { email: 'alice@example.com', full_name: 'Alice Martin', phone: '+1-514-555-1001' },
    { email: 'bob@example.com', full_name: 'Bob Chen', phone: '+1-514-555-1002' },
    { email: 'carol@example.com', full_name: 'Carol Dupont', phone: '+1-514-555-1003' },
  ];

  const tenants: Tenant[] = [];
  for (const td of tenantData) {
    const t = await tenantRepo.save(
      tenantRepo.create({ ...td, landlord_id: landlord.id, password_hash: tenantHash }),
    );
    tenants.push(t);
  }
  console.log('Tenants created');

  // Active leases (one per tenant, first unit of each property)
  const today = new Date();
  const leases: Lease[] = [];
  for (let i = 0; i < 3; i++) {
    const unit = allUnits[i][0];
    const startDate = new Date(today.getFullYear(), today.getMonth() - 3, 1);
    const endDate = new Date(today.getFullYear() + 1, today.getMonth(), 1);

    const lease = await leaseRepo.save(
      leaseRepo.create({
        unit_id: unit.id,
        tenant_id: tenants[i].id,
        landlord_id: landlord.id,
        start_date: startDate.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        monthly_rent: unit.base_rent,
        deposit_amount: (parseFloat(unit.base_rent) * 2).toFixed(2),
        deposit_paid_at: startDate.toISOString().split('T')[0],
        rent_due_day: 1,
        status: LeaseStatus.ACTIVE,
      }),
    );
    leases.push(lease);

    // Mark unit as occupied
    await unitRepo.update(unit.id, { status: UnitStatus.OCCUPIED });
  }
  console.log('Leases created');

  // 6 months of payment history
  const statuses = [
    PaymentStatus.PAID, PaymentStatus.PAID, PaymentStatus.PAID,
    PaymentStatus.PAID, PaymentStatus.LATE, PaymentStatus.PENDING,
  ];

  for (const lease of leases) {
    for (let m = 5; m >= 0; m--) {
      const d = new Date(today.getFullYear(), today.getMonth() - m, 1);
      const dueDate = d.toISOString().split('T')[0];
      const statusIndex = 5 - m;
      const status = statuses[statusIndex];

      await paymentRepo.save(
        paymentRepo.create({
          lease_id: lease.id,
          tenant_id: lease.tenant_id,
          landlord_id: landlord.id,
          amount: lease.monthly_rent,
          due_date: dueDate,
          payment_date:
            status === PaymentStatus.PAID
              ? new Date(d.getFullYear(), d.getMonth(), 3).toISOString().split('T')[0]
              : null,
          status,
          payment_method: status === PaymentStatus.PAID ? PaymentMethod.E_TRANSFER : null,
        }),
      );
    }
  }
  console.log('Payment history created');

  // 4 maintenance requests in different states
  const maintenanceData = [
    {
      unit_id: allUnits[0][0].id,
      tenant_id: tenants[0].id,
      title: 'Leaky faucet in kitchen',
      description: 'The kitchen faucet has been dripping for two days.',
      category: MaintenanceCategory.PLUMBING,
      priority: MaintenancePriority.MEDIUM,
      status: MaintenanceStatus.OPEN,
    },
    {
      unit_id: allUnits[1][0].id,
      tenant_id: tenants[1].id,
      title: 'Broken heating unit',
      description: 'The heating stopped working last night.',
      category: MaintenanceCategory.HEATING,
      priority: MaintenancePriority.URGENT,
      status: MaintenanceStatus.IN_PROGRESS,
      assigned_to: 'Mike the Technician',
    },
    {
      unit_id: allUnits[2][0].id,
      tenant_id: tenants[2].id,
      title: 'Electrical outlet not working',
      description: 'The outlet in the living room stopped working.',
      category: MaintenanceCategory.ELECTRICAL,
      priority: MaintenancePriority.HIGH,
      status: MaintenanceStatus.RESOLVED,
      resolved_at: new Date(),
    },
    {
      unit_id: allUnits[0][1].id,
      title: 'Front door lock stiff',
      description: 'The front door lock is very stiff and hard to turn.',
      category: MaintenanceCategory.STRUCTURAL,
      priority: MaintenancePriority.LOW,
      status: MaintenanceStatus.CLOSED,
      resolved_at: new Date(),
    },
  ];

  for (const md of maintenanceData) {
    await maintenanceRepo.save(maintenanceRepo.create({ ...md, landlord_id: landlord.id }));
  }
  console.log('Maintenance requests created');

  console.log('\n✅ Seed complete!');
  console.log('Demo credentials: demo@rentflow.app / Demo1234!');
  console.log('Tenant credentials: alice@example.com / Tenant1234!');
  await AppDataSource.destroy();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
