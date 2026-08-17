using TaskFlow.Api.DTOs;

namespace TaskFlow.Api.Interfaces;

public interface IAuthService
{
    Task<LoginResponseDto> LoginAsync(LoginRequestDto request);
    Task<UserInfoDto?> GetUserInfoAsync(int userId);
}
