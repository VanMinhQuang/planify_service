import { ApiProperty } from '@nestjs/swagger';
import { SafeUser, UserResponseDto } from '../../common/dto/user-response.dto';

export class AuthResponseDto {
  @ApiProperty({ type: UserResponseDto })
  user!: UserResponseDto;

  @ApiProperty()
  accessToken!: string;

  @ApiProperty()
  refreshToken!: string;

  static from(input: {
    user: SafeUser | UserResponseDto;
    accessToken: string;
    refreshToken: string;
  }): AuthResponseDto {
    return {
      user:
        input.user instanceof UserResponseDto
          ? input.user
          : UserResponseDto.from(input.user),
      accessToken: input.accessToken,
      refreshToken: input.refreshToken,
    };
  }
}
