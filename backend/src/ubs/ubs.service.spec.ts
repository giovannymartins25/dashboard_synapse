import { Test, TestingModule } from '@nestjs/testing';
import { UbsService } from './ubs.service';

describe('UbsService', () => {
  let service: UbsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [UbsService],
    }).compile();

    service = module.get<UbsService>(UbsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
