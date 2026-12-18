import { randomUUID } from 'node:crypto';
import { Repository } from '@readme/shared-types';

/** A temporary adapter for the REST exercise; replaced by DB adapters later. */
export class MemoryRepository<T extends { id: string }>
  implements Repository<T>
{
  protected readonly records = new Map<string, T>();

  async findById(id: string): Promise<T | null> {
    return this.records.get(id) ?? null;
  }

  async findAll(): Promise<T[]> {
    return [...this.records.values()];
  }

  async save(entity: T): Promise<T> {
    this.records.set(entity.id, entity);
    return entity;
  }

  async delete(id: string): Promise<boolean> {
    return this.records.delete(id);
  }
}

export function newId(): string {
  return randomUUID();
}
