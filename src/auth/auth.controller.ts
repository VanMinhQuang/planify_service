import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { AuthResponseDto } from './dto/auth-response.dto';
import {
  FirebaseLoginDto,
  PhonePasswordLoginDto,
  PhonePasswordRegisterDto,
  RefreshDto,
} from './dto/auth-request.dto';
import { AuthService } from './auth.service';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('firebase')
  @ApiOkResponse({ type: AuthResponseDto })
  firebase(@Body() dto: FirebaseLoginDto) {
    return this.authService.loginWithFirebase(dto.idToken);
  }

  @Post('google')
  @ApiOkResponse({ type: AuthResponseDto })
  google(@Body() dto: FirebaseLoginDto) {
    return this.authService.loginWithFirebase(dto.idToken);
  }

  @Post('phone/register')
  @ApiOkResponse({ type: AuthResponseDto })
  registerPhone(@Body() dto: PhonePasswordRegisterDto) {
    return this.authService.registerWithPhonePassword(dto);
  }

  @Post('phone/login')
  @ApiOkResponse({ type: AuthResponseDto })
  loginPhone(@Body() dto: PhonePasswordLoginDto) {
    return this.authService.loginWithPhonePassword(dto);
  }

  @Post('refresh')
  @ApiOkResponse({ type: AuthResponseDto })
  refresh(@Body() dto: RefreshDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('logout')
  logout(@CurrentUser() user: CurrentUserPayload) {
    return this.authService.logout(user.sub);
  }
}
