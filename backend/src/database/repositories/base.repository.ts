import { DatabaseService } from '../database.service';

export interface IBaseRepository<T> {
  findAll(params?: { skip?: number; take?: number; cursor?: any; where?: any; orderBy?: any }): Promise<T[]>;
  findById(id: string): Promise<T | null>;
  create(data: any): Promise<T>;
  update(id: string, data: any): Promise<T>;
  delete(id: string): Promise<T>;
}

export abstract class BaseRepository<T> implements IBaseRepository<T> {
  constructor(
    protected readonly db: DatabaseService,
    protected readonly modelName: string,
  ) {}

  protected get model() {
    return (this.db as any)[this.modelName];
  }

  async findAll(params?: { skip?: number; take?: number; cursor?: any; where?: any; orderBy?: any }): Promise<T[]> {
    return this.model.findMany(params);
  }

  async findById(id: string): Promise<T | null> {
    return this.model.findUnique({
      where: { id },
    });
  }

  async create(data: any): Promise<T> {
    return this.model.create({
      data,
    });
  }

  async update(id: string, data: any): Promise<T> {
    return this.model.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<T> {
    return this.model.delete({
      where: { id },
    });
  }
}
