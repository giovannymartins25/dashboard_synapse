import { Test, TestingModule } from '@nestjs/testing';
import { UbsController } from './ubs.controller';

describe('UbsController', () => {
  let controller: UbsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UbsController],
    }).compile();

    controller = module.get<UbsController>(UbsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
