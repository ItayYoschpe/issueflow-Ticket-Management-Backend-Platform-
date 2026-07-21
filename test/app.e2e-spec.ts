import { Test, TestingModule } from '@nestjs/testing';
import {
  ClassSerializerInterceptor,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { TicketsService } from '../src/tickets/tickets.service';
import { DataSource } from 'typeorm';

describe('IssueFlow E2E', () => {
  let app: INestApplication;
  let adminToken: string;
  let devToken: string;
  let adminUserId: number;
  let devUserId: number;
  let dev2UserId: number;
  let projectId: number;
  let ticketId: number;
  let ticket2Id: number;
  let commentId: number;

  beforeAll(async () => {
    process.env.DB_NAME = 'issueflow_test';
    process.env.DB_PORT = '5432';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    app.useGlobalInterceptors(
      new ClassSerializerInterceptor(app.get(Reflector)),
    );
    await app.init();

    const dataSource = app.get(DataSource);
    await dataSource.synchronize(true);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Users', () => {
    it('POST /users - create admin user', async () => {
      const res = await request(app.getHttpServer())
        .post('/users')
        .send({
          username: 'admin1',
          email: 'admin1@example.com',
          fullName: 'Admin One',
          role: 'ADMIN',
          password: 'adminpass',
        })
        .expect(201);

      expect(res.body.username).toBe('admin1');
      expect(res.body.role).toBe('ADMIN');
      expect(res.body.passwordHash).toBeUndefined();
      adminUserId = res.body.id;
    });

    it('POST /users - create developer user', async () => {
      const res = await request(app.getHttpServer())
        .post('/users')
        .send({
          username: 'dev1',
          email: 'dev1@example.com',
          fullName: 'Dev One',
          role: 'DEVELOPER',
          password: 'devpass',
        })
        .expect(201);

      expect(res.body.role).toBe('DEVELOPER');
      devUserId = res.body.id;
    });

    it('POST /users - create second developer', async () => {
      const res = await request(app.getHttpServer())
        .post('/users')
        .send({
          username: 'dev2',
          email: 'dev2@example.com',
          fullName: 'Dev Two',
          role: 'DEVELOPER',
          password: 'devpass2',
        })
        .expect(201);

      dev2UserId = res.body.id;
    });

    it('POST /users - reject invalid role', async () => {
      await request(app.getHttpServer())
        .post('/users')
        .send({
          username: 'bad',
          email: 'bad@example.com',
          fullName: 'Bad',
          role: 'MANAGER',
        })
        .expect(400);
    });

    it('POST /users - reject invalid email', async () => {
      await request(app.getHttpServer())
        .post('/users')
        .send({
          username: 'bad2',
          email: 'not-an-email',
          fullName: 'Bad',
          role: 'DEVELOPER',
        })
        .expect(400);
    });

    it('GET /users - should list all users', async () => {
      // Need auth first - login as admin
      const loginRes = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ username: 'admin1', password: 'adminpass' })
        .expect(200);

      adminToken = loginRes.body.accessToken;

      const res = await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.length).toBeGreaterThanOrEqual(3);
    });

    it('GET /users/:userId - should get user by id', async () => {
      const res = await request(app.getHttpServer())
        .get(`/users/${devUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.id).toBe(devUserId);
      expect(res.body.fullName).toBe('Dev One');
    });

    it('PATCH /users/:userId - update user', async () => {
      await request(app.getHttpServer())
        .patch(`/users/${devUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ fullName: 'Dev One Updated' })
        .expect(200);

      const res = await request(app.getHttpServer())
        .get(`/users/${devUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.fullName).toBe('Dev One Updated');
    });
  });

  describe('Auth', () => {
    it('POST /auth/login - should return JWT', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ username: 'dev1', password: 'devpass' })
        .expect(200);

      expect(res.body.accessToken).toBeDefined();
      expect(res.body.tokenType).toBe('Bearer');
      expect(res.body.expiresIn).toBe(3600);
      devToken = res.body.accessToken;
    });

    it('POST /auth/login - reject wrong password', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ username: 'dev1', password: 'wrong' })
        .expect(401);
    });

    it('GET /auth/me - should return current user', async () => {
      const res = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${devToken}`)
        .expect(200);

      expect(res.body.username).toBe('dev1');
    });

    it('POST /auth/logout - should invalidate token', async () => {
      // Create a separate token to logout
      const loginRes = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ username: 'dev1', password: 'devpass' })
        .expect(200);

      const tempToken = loginRes.body.accessToken;

      await request(app.getHttpServer())
        .post('/auth/logout')
        .set('Authorization', `Bearer ${tempToken}`)
        .expect(200);

      // Token should now be invalid
      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${tempToken}`)
        .expect(401);
    });

    it('should reject unauthenticated access', async () => {
      await request(app.getHttpServer()).get('/projects').expect(401);
    });
  });

  describe('Projects', () => {
    it('POST /projects - create project', async () => {
      const res = await request(app.getHttpServer())
        .post('/projects')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Test Project',
          description: 'A test project',
          ownerId: adminUserId,
        })
        .expect(201);

      expect(res.body.name).toBe('Test Project');
      expect(res.body.ownerId).toBe(adminUserId);
      projectId = res.body.id;
    });

    it('GET /projects - list projects', async () => {
      const res = await request(app.getHttpServer())
        .get('/projects')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.length).toBeGreaterThanOrEqual(1);
    });

    it('GET /projects/:id - get by id', async () => {
      const res = await request(app.getHttpServer())
        .get(`/projects/${projectId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.id).toBe(projectId);
    });

    it('PATCH /projects/:id - update project', async () => {
      await request(app.getHttpServer())
        .patch(`/projects/${projectId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Project' })
        .expect(200);
    });

    it('DELETE /projects/:id - soft delete', async () => {
      // Create a project to delete
      const createRes = await request(app.getHttpServer())
        .post('/projects')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'To Delete',
          description: 'will be deleted',
          ownerId: adminUserId,
        })
        .expect(201);

      const deleteId = createRes.body.id;

      await request(app.getHttpServer())
        .delete(`/projects/${deleteId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // Should not appear in normal listing
      const listRes = await request(app.getHttpServer())
        .get('/projects')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const found = listRes.body.find((p: any) => p.id === deleteId);
      expect(found).toBeUndefined();
    });

    it('GET /projects/deleted - list soft-deleted (ADMIN only)', async () => {
      const res = await request(app.getHttpServer())
        .get('/projects/deleted')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.length).toBeGreaterThanOrEqual(1);
    });

    it('GET /projects/deleted - reject for DEVELOPER', async () => {
      await request(app.getHttpServer())
        .get('/projects/deleted')
        .set('Authorization', `Bearer ${devToken}`)
        .expect(403);
    });

    it('POST /projects/:id/restore - restore (ADMIN only)', async () => {
      const deletedRes = await request(app.getHttpServer())
        .get('/projects/deleted')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const deletedId = deletedRes.body[0].id;

      await request(app.getHttpServer())
        .post(`/projects/${deletedId}/restore`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('POST /projects/:id/restore - reject for DEVELOPER', async () => {
      await request(app.getHttpServer())
        .post(`/projects/${projectId}/restore`)
        .set('Authorization', `Bearer ${devToken}`)
        .expect(403);
    });
  });

  describe('Tickets', () => {
    it('POST /tickets - create ticket', async () => {
      const res = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Fix login bug',
          description: 'Login page is broken',
          status: 'TODO',
          priority: 'HIGH',
          type: 'BUG',
          projectId,
          assigneeId: devUserId,
        })
        .expect(201);

      expect(res.body.title).toBe('Fix login bug');
      expect(res.body.status).toBe('TODO');
      expect(res.body.isOverdue).toBe(false);
      ticketId = res.body.id;
    });

    it('POST /tickets - create second ticket for dependencies', async () => {
      const res = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Setup CI',
          description: 'Setup continuous integration pipeline',
          status: 'TODO',
          priority: 'MEDIUM',
          type: 'TECHNICAL',
          projectId,
          assigneeId: dev2UserId,
        })
        .expect(201);

      ticket2Id = res.body.id;
    });

    it('GET /tickets?projectId - list tickets', async () => {
      const res = await request(app.getHttpServer())
        .get(`/tickets?projectId=${projectId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.data.length).toBeGreaterThanOrEqual(2);
      expect(res.body.total).toBeGreaterThanOrEqual(2);
    });

    it('GET /tickets/:id - get ticket', async () => {
      const res = await request(app.getHttpServer())
        .get(`/tickets/${ticketId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.id).toBe(ticketId);
      expect(res.body.projectId).toBe(projectId);
    });

    it('PATCH /tickets/:id - forward transition TODO -> IN_PROGRESS', async () => {
      await request(app.getHttpServer())
        .patch(`/tickets/${ticketId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'IN_PROGRESS' })
        .expect(200);
    });

    it('PATCH /tickets/:id - reject backward transition IN_PROGRESS -> TODO', async () => {
      await request(app.getHttpServer())
        .patch(`/tickets/${ticketId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'TODO' })
        .expect(400);
    });

    it('PATCH /tickets/:id - forward to IN_REVIEW', async () => {
      await request(app.getHttpServer())
        .patch(`/tickets/${ticketId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'IN_REVIEW' })
        .expect(200);
    });

    it('PATCH /tickets/:id - forward to DONE', async () => {
      await request(app.getHttpServer())
        .patch(`/tickets/${ticketId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'DONE' })
        .expect(200);
    });

    it('PATCH /tickets/:id - reject update on DONE ticket', async () => {
      await request(app.getHttpServer())
        .patch(`/tickets/${ticketId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ title: 'New title' })
        .expect(400);
    });

    it('DELETE /tickets/:id - soft delete', async () => {
      // Create a ticket to delete
      const createRes = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'To Delete',
          description: 'Ticket to test soft delete',
          status: 'TODO',
          priority: 'LOW',
          type: 'BUG',
          projectId,
        })
        .expect(201);

      const delId = createRes.body.id;

      await request(app.getHttpServer())
        .delete(`/tickets/${delId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // Should not appear in normal listing
      const listRes = await request(app.getHttpServer())
        .get(`/tickets?projectId=${projectId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const found = listRes.body.data.find((t: any) => t.id === delId);
      expect(found).toBeUndefined();
    });

    it('GET /tickets/deleted - list soft-deleted (ADMIN only)', async () => {
      const res = await request(app.getHttpServer())
        .get(`/tickets/deleted?projectId=${projectId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.length).toBeGreaterThanOrEqual(1);
    });

    it('GET /tickets/deleted - reject for DEVELOPER', async () => {
      await request(app.getHttpServer())
        .get(`/tickets/deleted?projectId=${projectId}`)
        .set('Authorization', `Bearer ${devToken}`)
        .expect(403);
    });

    it('POST /tickets/:id/restore - restore soft-deleted (ADMIN)', async () => {
      const deletedRes = await request(app.getHttpServer())
        .get(`/tickets/deleted?projectId=${projectId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const delId = deletedRes.body[0].id;

      await request(app.getHttpServer())
        .post(`/tickets/${delId}/restore`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  describe('Auto-Assignment', () => {
    it('should auto-assign to least-loaded DEVELOPER', async () => {
      const res = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Auto Assign Test',
          description: 'Test automatic assignment to least-loaded developer',
          status: 'TODO',
          priority: 'MEDIUM',
          type: 'FEATURE',
          projectId,
        })
        .expect(201);

      // Should have been auto-assigned to a developer
      expect(res.body.assigneeId).toBeDefined();
      expect(res.body.assigneeId).not.toBeNull();
    });

    it('GET /projects/:id/workload - returns sorted workload', async () => {
      const res = await request(app.getHttpServer())
        .get(`/projects/${projectId}/workload`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      if (res.body.length > 1) {
        expect(res.body[0].openTicketCount).toBeLessThanOrEqual(
          res.body[1].openTicketCount,
        );
      }
    });
  });

  describe('Dependencies', () => {
    let blockedTicketId: number;
    let blockerTicketId: number;

    beforeAll(async () => {
      const r1 = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Blocked',
          description: 'Ticket that is blocked by another ticket',
          status: 'TODO',
          priority: 'MEDIUM',
          type: 'BUG',
          projectId,
          assigneeId: devUserId,
        })
        .expect(201);
      blockedTicketId = r1.body.id;

      const r2 = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Blocker',
          description: 'Ticket that blocks another ticket',
          status: 'TODO',
          priority: 'MEDIUM',
          type: 'BUG',
          projectId,
          assigneeId: dev2UserId,
        })
        .expect(201);
      blockerTicketId = r2.body.id;
    });

    it('POST /tickets/:id/dependencies - add dependency', async () => {
      await request(app.getHttpServer())
        .post(`/tickets/${blockedTicketId}/dependencies`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ blockedBy: blockerTicketId })
        .expect(201);
    });

    it('GET /tickets/:id/dependencies - list dependencies', async () => {
      const res = await request(app.getHttpServer())
        .get(`/tickets/${blockedTicketId}/dependencies`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.length).toBe(1);
      expect(res.body[0].id).toBe(blockerTicketId);
    });

    it('should reject DONE transition with unresolved blockers', async () => {
      // Move blocked ticket forward to IN_REVIEW
      await request(app.getHttpServer())
        .patch(`/tickets/${blockedTicketId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'IN_PROGRESS' })
        .expect(200);

      await request(app.getHttpServer())
        .patch(`/tickets/${blockedTicketId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'IN_REVIEW' })
        .expect(200);

      // Try to move to DONE - should fail because blocker is not DONE
      await request(app.getHttpServer())
        .patch(`/tickets/${blockedTicketId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'DONE' })
        .expect(400);
    });

    it('should allow DONE when blockers are resolved', async () => {
      // Resolve the blocker
      await request(app.getHttpServer())
        .patch(`/tickets/${blockerTicketId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'IN_PROGRESS' })
        .expect(200);
      await request(app.getHttpServer())
        .patch(`/tickets/${blockerTicketId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'IN_REVIEW' })
        .expect(200);
      await request(app.getHttpServer())
        .patch(`/tickets/${blockerTicketId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'DONE' })
        .expect(200);

      // Now blocked ticket should be able to move to DONE
      await request(app.getHttpServer())
        .patch(`/tickets/${blockedTicketId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'DONE' })
        .expect(200);
    });

    it('DELETE /tickets/:id/dependencies/:blockerId - remove', async () => {
      // Create new tickets for this test
      const r1 = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'DelDep1',
          description: 'First ticket for dependency deletion test',
          status: 'TODO',
          priority: 'LOW',
          type: 'FEATURE',
          projectId,
        })
        .expect(200);
      const r2 = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'DelDep2',
          description: 'Second ticket for dependency deletion test',
          status: 'TODO',
          priority: 'LOW',
          type: 'FEATURE',
          projectId,
        })
        .expect(200);

      await request(app.getHttpServer())
        .post(`/tickets/${r1.body.id}/dependencies`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ blockedBy: r2.body.id })
        .expect(200);

      await request(app.getHttpServer())
        .delete(`/tickets/${r1.body.id}/dependencies/${r2.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  describe('Comments', () => {
    it('POST /tickets/:id/comments - create comment with mention', async () => {
      const res = await request(app.getHttpServer())
        .post(`/tickets/${ticket2Id}/comments`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          content: 'Hello @admin1! Please review.',
        })
        .expect(201);

      expect(res.body.content).toBe('Hello @admin1! Please review.');
      expect(res.body.mentionedUsers.length).toBe(1);
      expect(res.body.mentionedUsers[0].username).toBe('admin1');
      commentId = res.body.id;
    });

    it('GET /tickets/:id/comments - list comments', async () => {
      const res = await request(app.getHttpServer())
        .get(`/tickets/${ticket2Id}/comments`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.length).toBeGreaterThanOrEqual(1);
      expect(res.body[0].mentionedUsers).toBeDefined();
    });

    it('PATCH /tickets/:id/comments/:commentId - update with new mention', async () => {
      await request(app.getHttpServer())
        .patch(`/tickets/${ticket2Id}/comments/${commentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ content: 'Updated @dev1 and @dev2!' })
        .expect(200);
    });

    it('should re-evaluate mentions on update', async () => {
      const res = await request(app.getHttpServer())
        .get(`/tickets/${ticket2Id}/comments`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const updated = res.body.find((c: any) => c.id === commentId);
      expect(updated.mentionedUsers.length).toBe(2);
    });

    it('case-insensitive mentions', async () => {
      const res = await request(app.getHttpServer())
        .post(`/tickets/${ticket2Id}/comments`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          content: 'Hey @ADMIN1 are you there?',
        })
        .expect(201);

      expect(res.body.mentionedUsers.length).toBe(1);
      expect(res.body.mentionedUsers[0].username).toBe('admin1');
    });

    it('DELETE /tickets/:id/comments/:commentId', async () => {
      const createRes = await request(app.getHttpServer())
        .post(`/tickets/${ticket2Id}/comments`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ content: 'To delete' })
        .expect(201);

      await request(app.getHttpServer())
        .delete(`/tickets/${ticket2Id}/comments/${createRes.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  describe('Mentions', () => {
    it('GET /users/:userId/mentions - returns mentions newest first', async () => {
      const res = await request(app.getHttpServer())
        .get(`/users/${adminUserId}/mentions`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.data).toBeDefined();
      expect(res.body.total).toBeGreaterThanOrEqual(1);
      expect(res.body.page).toBe(1);
    });

    it('GET /users/:userId/mentions - supports pagination', async () => {
      const res = await request(app.getHttpServer())
        .get(`/users/${adminUserId}/mentions?page=1&pageSize=1`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.data.length).toBeLessThanOrEqual(1);
    });
  });

  describe('Audit Logs', () => {
    it('GET /audit-logs - should have logs', async () => {
      const res = await request(app.getHttpServer())
        .get('/audit-logs')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.length).toBeGreaterThan(0);
    });

    it('GET /audit-logs?entityType=TICKET - filter by entityType', async () => {
      const res = await request(app.getHttpServer())
        .get('/audit-logs?entityType=TICKET')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      res.body.forEach((log: any) => {
        expect(log.entityType).toBe('TICKET');
      });
    });

    it('GET /audit-logs?action=CREATE - filter by action', async () => {
      const res = await request(app.getHttpServer())
        .get('/audit-logs?action=CREATE')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      res.body.forEach((log: any) => {
        expect(log.action).toBe('CREATE');
      });
    });

    it('GET /audit-logs?actor=SYSTEM - filter by actor', async () => {
      const res = await request(app.getHttpServer())
        .get('/audit-logs?actor=SYSTEM')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      res.body.forEach((log: any) => {
        expect(log.actor).toBe('SYSTEM');
      });
    });
  });

  describe('Attachments', () => {
    it('POST /tickets/:id/attachments - upload valid file', async () => {
      const res = await request(app.getHttpServer())
        .post(`/tickets/${ticket2Id}/attachments`)
        .set('Authorization', `Bearer ${adminToken}`)
        .attach('file', Buffer.from('hello world'), {
          filename: 'test.txt',
          contentType: 'text/plain',
        })
        .expect(200);

      expect(res.body.filename).toBe('test.txt');
      expect(res.body.contentType).toBe('text/plain');
      expect(res.body.ticketId).toBe(ticket2Id);
    });

    it('POST /tickets/:id/attachments - reject unsupported MIME type', async () => {
      await request(app.getHttpServer())
        .post(`/tickets/${ticket2Id}/attachments`)
        .set('Authorization', `Bearer ${adminToken}`)
        .attach('file', Buffer.from('test'), {
          filename: 'test.exe',
          contentType: 'application/octet-stream',
        })
        .expect(415);
    });

    it('POST /tickets/:id/attachments - reject too large file', async () => {
      const largeBuffer = Buffer.alloc(11 * 1024 * 1024);
      await request(app.getHttpServer())
        .post(`/tickets/${ticket2Id}/attachments`)
        .set('Authorization', `Bearer ${adminToken}`)
        .attach('file', largeBuffer, {
          filename: 'large.txt',
          contentType: 'text/plain',
        })
        .expect(413);
    });
  });

  describe('CSV Export/Import', () => {
    it('GET /tickets/export?projectId - should return CSV', async () => {
      const res = await request(app.getHttpServer())
        .get(`/tickets/export?projectId=${projectId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.headers['content-type']).toContain('text/csv');
      expect(res.text).toContain('id,title');
    });

    it('POST /tickets/import - should import CSV', async () => {
      const csv =
        'title,description,status,priority,type,assigneeId\n' +
        'Imported Bug,desc,TODO,HIGH,BUG,\n' +
        '"Imported Feature, with comma","quoted ""desc""",TODO,MEDIUM,FEATURE,\n';

      const res = await request(app.getHttpServer())
        .post('/tickets/import')
        .set('Authorization', `Bearer ${adminToken}`)
        .field('projectId', String(projectId))
        .attach('file', Buffer.from(csv), {
          filename: 'import.csv',
          contentType: 'text/csv',
        })
        .expect(200);

      expect(res.body.created).toBe(2);
      expect(res.body.failed).toBe(0);
    });

    it('POST /tickets/import - should report invalid rows', async () => {
      const csv =
        'title,description,status,priority,type,assigneeId\n' +
        ',missing title,TODO,HIGH,BUG,\n' +
        'Valid,desc,TODO,HIGH,BUG,\n';

      const res = await request(app.getHttpServer())
        .post('/tickets/import')
        .set('Authorization', `Bearer ${adminToken}`)
        .field('projectId', String(projectId))
        .attach('file', Buffer.from(csv), {
          filename: 'import2.csv',
          contentType: 'text/csv',
        })
        .expect(200);

      expect(res.body.created).toBe(1);
      expect(res.body.failed).toBe(1);
      expect(res.body.errors.length).toBe(1);
    });

    it('CSV handles commas and quotes inside values', async () => {
      const csv =
        'title,description,status,priority,type,assigneeId\n' +
        '"Title, with comma","She said ""hello""",TODO,LOW,TECHNICAL,\n';

      const res = await request(app.getHttpServer())
        .post('/tickets/import')
        .set('Authorization', `Bearer ${adminToken}`)
        .field('projectId', String(projectId))
        .attach('file', Buffer.from(csv), {
          filename: 'import3.csv',
          contentType: 'text/csv',
        })
        .expect(200);

      expect(res.body.created).toBe(1);
    });
  });

  describe('Auto-Escalation', () => {
    it('should escalate overdue ticket priority', async () => {
      // Create overdue ticket with LOW priority
      const res = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Overdue Ticket',
          description: 'Ticket to test auto-escalation of overdue items',
          status: 'TODO',
          type: 'BUG',
          priority: 'LOW',
          projectId,
          dueDate: '2020-01-01T00:00:00Z',
        })
        .expect(200);

      const overdueId = res.body.id;

      // Manually trigger escalation via the service
      // We need to access the service through the app
      const ticketsService = app.get(TicketsService);
      await ticketsService.escalateOverdueTickets();

      const ticketRes = await request(app.getHttpServer())
        .get(`/tickets/${overdueId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(ticketRes.body.priority).toBe('MEDIUM');
    });

    it('manual priority change clears isOverdue', async () => {
      // Create a CRITICAL overdue ticket
      const res = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Critical Overdue',
          description: 'Test manual priority change clears isOverdue flag',
          status: 'TODO',
          type: 'BUG',
          priority: 'HIGH',
          projectId,
          dueDate: '2020-01-01T00:00:00Z',
        })
        .expect(200);

      const critId = res.body.id;

      // Escalate to CRITICAL
      const ticketsService = app.get(TicketsService);
      await ticketsService.escalateOverdueTickets();

      // Verify it's now CRITICAL and overdue
      let ticketRes = await request(app.getHttpServer())
        .get(`/tickets/${critId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(ticketRes.body.priority).toBe('CRITICAL');
      expect(ticketRes.body.isOverdue).toBe(true);

      // Manual priority change should clear isOverdue
      await request(app.getHttpServer())
        .patch(`/tickets/${critId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ priority: 'MEDIUM' })
        .expect(200);

      ticketRes = await request(app.getHttpServer())
        .get(`/tickets/${critId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(ticketRes.body.isOverdue).toBe(false);
    });
  });

  describe('Attachment Delete', () => {
    it('should delete an uploaded attachment', async () => {
      // Ensure ticket2Id is valid for this test
      if (!ticket2Id) {
        // Create a new ticket if ticket2Id is not set
        const ticketRes = await request(app.getHttpServer())
          .post('/tickets')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            title: 'Attachment Test Ticket',
            description: 'Ticket for attachment deletion test',
            status: 'TODO',
            priority: 'LOW',
            type: 'BUG',
            projectId,
          })
          .expect(200);
        ticket2Id = ticketRes.body.id;
      }

      const uploadRes = await request(app.getHttpServer())
        .post(`/tickets/${ticket2Id}/attachments`)
        .set('Authorization', `Bearer ${adminToken}`)
        .attach('file', Buffer.from('delete me'), {
          filename: 'todelete.txt',
          contentType: 'text/plain',
        })
        .expect(200);

      const attachmentId = uploadRes.body.id;

      await request(app.getHttpServer())
        .delete(`/tickets/${ticket2Id}/attachments/${attachmentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  describe('Dependency Edge Cases', () => {
    it('should reject self-dependency', async () => {
      const t = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Self Dep',
          description: 'Test self-dependency rejection',
          status: 'TODO',
          priority: 'LOW',
          type: 'BUG',
          projectId,
        })
        .expect(200);

      await request(app.getHttpServer())
        .post(`/tickets/${t.body.id}/dependencies`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ blockedBy: t.body.id })
        .expect(400);
    });

    it('should reject cross-project dependency', async () => {
      const proj2 = await request(app.getHttpServer())
        .post('/projects')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'CrossProj', description: 'other', ownerId: adminUserId })
        .expect(200);

      const t1 = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Proj1Ticket',
          description: 'Ticket in project 1',
          status: 'TODO',
          priority: 'LOW',
          type: 'BUG',
          projectId,
        })
        .expect(200);

      const t2 = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Proj2Ticket',
          description: 'Ticket in project 2',
          status: 'TODO',
          priority: 'LOW',
          type: 'BUG',
          projectId: proj2.body.id,
        })
        .expect(200);

      await request(app.getHttpServer())
        .post(`/tickets/${t1.body.id}/dependencies`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ blockedBy: t2.body.id })
        .expect(400);
    });

    it('should reject dependency cycle (A->B then B->A)', async () => {
      const tA = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Cycle A',
          description: 'Ticket A for cycle test',
          status: 'TODO',
          priority: 'LOW',
          type: 'FEATURE',
          projectId,
        })
        .expect(200);

      const tB = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Cycle B',
          description: 'Ticket B for cycle test',
          status: 'TODO',
          priority: 'LOW',
          type: 'FEATURE',
          projectId,
        })
        .expect(200);

      await request(app.getHttpServer())
        .post(`/tickets/${tA.body.id}/dependencies`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ blockedBy: tB.body.id })
        .expect(200);

      await request(app.getHttpServer())
        .post(`/tickets/${tB.body.id}/dependencies`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ blockedBy: tA.body.id })
        .expect(400);
    });
  });

  describe('User Delete', () => {
    it('DELETE /users/:userId - delete user', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/users')
        .send({
          username: 'todelete',
          email: 'todelete@example.com',
          fullName: 'To Delete',
          role: 'DEVELOPER',
          password: 'pass',
        })
        .expect(200);

      await request(app.getHttpServer())
        .delete(`/users/${createRes.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      await request(app.getHttpServer())
        .get(`/users/${createRes.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });
  });
});
