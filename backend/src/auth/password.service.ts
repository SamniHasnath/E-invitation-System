import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { ARGON2_OPTIONS } from '../common/utils/argon2-options';

/**
 * Argon2id password hashing (OWASP-recommended parameters: 19 MiB, t=2, p=1).
 * A dummy hash is verified when an account does not exist so that login
 * response time does not reveal whether an email is registered.
 */
@Injectable()
export class PasswordService {
  private dummyHash?: Promise<string>;

  hash(plain: string): Promise<string> {
    return argon2.hash(plain, ARGON2_OPTIONS);
  }

  async verify(hash: string, plain: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, plain);
    } catch {
      return false;
    }
  }

  /** Burn comparable CPU time for unknown accounts (timing-attack mitigation). */
  async verifyDummy(plain: string): Promise<false> {
    this.dummyHash ??= this.hash('dummy-password-for-timing-equalisation');
    await this.verify(await this.dummyHash, plain);
    return false;
  }
}
