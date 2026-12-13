
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './user.schema';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private userModel: Model<UserDocument>,
  ) {}

  async create(data: {
    name: string;
    email: string;
    password: string;
  }) {
    return this.userModel.create(data);
  }

  async findByEmail(email: string) {
    return this.userModel
      .findOne({ email })
      .select('+password')
      .exec();
  }

  async findById(id: string) {
    return this.userModel.findById(id).exec();
  }
}
