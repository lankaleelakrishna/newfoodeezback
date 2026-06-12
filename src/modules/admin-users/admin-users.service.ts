import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { UserEntity } from '../../entities/user.entity';
import { UpdateUserActiveDto } from './dto/update-user-active.dto';

@Injectable()
export class AdminUsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
  ) {}

  async listUsers(opts: { page: number; limit: number; search?: string }) {
    const where: any[] = [];
    if (opts.search) {
      const term = `%${opts.search.trim()}%`;
      where.push({ email: ILike(term) });
      where.push({ displayName: ILike(term) });
    } else {
      where.push({});
    }

    const [data, total] = await this.userRepo.findAndCount({
      where,
      select: ['id', 'email', 'displayName', 'role', 'isActive', 'createdAt', 'updatedAt'],
      order: { createdAt: 'DESC' },
      skip: (opts.page - 1) * opts.limit,
      take: opts.limit,
    });

    return {
      data,
      meta: {
        total,
        page: opts.page,
        limit: opts.limit,
        totalPages: Math.ceil(total / opts.limit),
        hasNextPage: opts.page * opts.limit < total,
        hasPrevPage: opts.page > 1,
      },
    };
  }

  async updateUserActive(userId: string, dto: UpdateUserActiveDto) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    user.isActive = dto.isActive;
    await this.userRepo.save(user);
    return { id: user.id, isActive: user.isActive };
  }
}
