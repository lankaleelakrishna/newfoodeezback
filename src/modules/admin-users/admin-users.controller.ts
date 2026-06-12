import { Controller, Get, Query, DefaultValuePipe, ParseIntPipe, Patch, Param, Body, UseGuards } from '@nestjs/common';
import { AdminUsersService } from './admin-users.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../entities/user.entity';
import { UpdateUserActiveDto } from './dto/update-user-active.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SuperAdmin)
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly service: AdminUsersService) {}

  @Get()
  listUsers(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('search') search?: string,
  ) {
    return this.service.listUsers({ page, limit, search });
  }

  @Patch(':userId/status')
  updateUserStatus(@Param('userId') userId: string, @Body() dto: UpdateUserActiveDto) {
    return this.service.updateUserActive(userId, dto);
  }
}
