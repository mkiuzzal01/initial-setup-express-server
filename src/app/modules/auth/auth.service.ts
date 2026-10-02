import status from 'http-status';
import AppError from '../../errors/AppError';
import { IUser } from '../user/user.interface';
import { User } from '../user/user.model';
import config from '../../config';
import { TChangePassword, TResetPassword } from './auth.interface';
import bcrypt from 'bcrypt';
import { sendMail } from '../../utils/sendMail';
import { createToken, verifyToken } from './auth.utils';

const loginUser = async (payload: IUser) => {
  const isUserExist = await User.findOne({
    email: payload?.email,
  });
  if (!isUserExist) {
    throw new AppError(status.NOT_FOUND, 'User not found');
  }

  const isDeleted = isUserExist?.isDeleted;
  if (isDeleted === true) {
    throw new AppError(status.FORBIDDEN, 'User is deleted');
  }
  const userStatus = isUserExist?.status;

  if (userStatus === 'blocked') {
    throw new AppError(status.FORBIDDEN, 'User is blocked');
  }

  //check the provided password is exist:
  const isPasswordMatch = await User.isPasswordMatch(
    payload?.password,
    isUserExist?.password,
  );
  if (!isPasswordMatch) {
    throw new AppError(status.UNAUTHORIZED, 'Invalid credentials');
  }

  // generate access token:
  const jwtPayload = {
    email: isUserExist?.email,
    role: isUserExist?.role,
  };

  //generate access token:
  const accessToken = createToken(
    jwtPayload,
    config.jwt_secret as string,
    config.jwt_expiration as string,
  );

  //generate refresh token:
  const refreshToken = createToken(
    jwtPayload,
    config.jwt_refresh_secret as string,
    config.jwt_refresh_expiration as string,
  );

  //then finally login  user:
  return {
    accessToken,
    refreshToken,
    needsPasswordChange: isUserExist?.needsPasswordChange,
  };
};

const registerUser = async (payload: IUser) => {
  const isUserExist = await User.findOne({
    email: payload?.email,
  });
  if (isUserExist) {
    throw new AppError(status.CONFLICT, 'User already exists');
  }
  const result = await User.create(payload);
  return result;
};

export const AuthService = {
  loginUser,
  registerUser,
};
