import { Test, TestingModule } from '@nestjs/testing';
import { CompanyService } from './company.service';
import { DatabaseService } from '../../database/database.service';
import { EncryptionService } from '../../infrastructure/encryption/encryption.service';

describe('CompanyService - Employee Code Generation (YYDDNNNN)', () => {
  let service: CompanyService;
  let databaseService: any;

  beforeEach(async () => {
    databaseService = {
      employee: {
        count: jest.fn(),
        findFirst: jest.fn(),
      },
      department: {
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CompanyService,
        { provide: DatabaseService, useValue: databaseService },
        {
          provide: EncryptionService,
          useValue: {
            encrypt: jest.fn((v: string) => `enc:${v}`),
            decrypt: jest.fn((v: string) => (v?.startsWith('enc:') ? v.slice(4) : v)),
          },
        },
        {
          provide: 'StorageInterface',
          useValue: {
            uploadFile: jest.fn(),
            getPresignedUrl: jest.fn(),
            deleteFile: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<CompanyService>(CompanyService);
  });

  describe('getDepartmentCode', () => {
    it('should return department code from tenant directly', () => {
      expect(service.getDepartmentCode('01')).toBe('01');
      expect(service.getDepartmentCode('06')).toBe('06');
      expect(service.getDepartmentCode('ENG')).toBe('ENG');
    });

    it('should fallback to 00 if department code is missing or empty', () => {
      expect(service.getDepartmentCode('')).toBe('00');
      expect(service.getDepartmentCode(null)).toBe('00');
      expect(service.getDepartmentCode(undefined)).toBe('00');
    });
  });

  describe('generateEmployeeCode', () => {
    it('should generate YYDDNNNN for 1st employee with tenant department code 01 in 2026', async () => {
      databaseService.department.findUnique.mockResolvedValue({
        id: 'dept-1',
        name: 'Engineering',
        code: '01',
      });
      databaseService.employee.count.mockResolvedValue(0);
      databaseService.employee.findFirst.mockResolvedValue(null);

      const code = await service.generateEmployeeCode('tenant-123', 'dept-1', new Date('2026-03-15'));
      expect(code).toBe('26010001');
    });

    it('should generate YYDDNNNN for 15th employee with tenant department code 06 in 2026', async () => {
      databaseService.department.findUnique.mockResolvedValue({
        id: 'dept-2',
        name: 'Human Resources',
        code: '06',
      });
      databaseService.employee.count.mockResolvedValue(14);
      databaseService.employee.findFirst.mockResolvedValue(null);

      const code = await service.generateEmployeeCode('tenant-123', 'dept-2', new Date('2026-07-28'));
      expect(code).toBe('26060015');
    });

    it('should handle collision by incrementing sequence', async () => {
      databaseService.department.findUnique.mockResolvedValue({
        id: 'dept-1',
        name: 'Engineering',
        code: '01',
      });
      databaseService.employee.count.mockResolvedValue(0);
      databaseService.employee.findFirst
        .mockResolvedValueOnce({ id: 'existing-1' }) // 26010001 taken
        .mockResolvedValueOnce(null); // 26010002 free

      const code = await service.generateEmployeeCode('tenant-123', 'dept-1', new Date('2026-01-01'));
      expect(code).toBe('26010002');
    });
  });
});
