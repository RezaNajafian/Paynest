import { PaynestValidationError, UnknownGatewayError } from './core/errors';
import { PaymentGateway } from './core/gateway';

export type GatewayMap = Readonly<Record<string, PaymentGateway>>;

export type GatewayName<Gateways extends GatewayMap> = Extract<
    keyof Gateways,
    string
>;

const GATEWAY_NAME = /^[A-Za-z][\w-]{0,63}$/u;

export class Paynest<Gateways extends GatewayMap = GatewayMap> {
    readonly #gateways: Gateways;

    constructor(gateways: Gateways) {
        validateGateways(gateways);
        this.#gateways = Object.freeze({ ...gateways });
    }

    get names(): GatewayName<Gateways>[] {
        return Object.keys(this.#gateways).filter((name) => this.has(name));
    }

    has(name: string): name is GatewayName<Gateways> {
        return Object.hasOwn(this.#gateways, name);
    }

    get<Name extends GatewayName<Gateways>>(name: Name): Gateways[Name] {
        if (!this.has(name)) {
            throw new UnknownGatewayError(name, Object.keys(this.#gateways));
        }

        return this.#gateways[name];
    }

    resolve(name: string): PaymentGateway {
        const gateway = this.has(name) ? this.#gateways[name] : undefined;

        if (!gateway) {
            throw new UnknownGatewayError(name, Object.keys(this.#gateways));
        }

        return gateway;
    }

    entries(): Array<[string, PaymentGateway]> {
        return Object.entries(this.#gateways);
    }
}

export function createPaynest<const Gateways extends GatewayMap>(
    gateways: Gateways,
): Paynest<Gateways> {
    return new Paynest(gateways);
}

function validateGateways(
    gateways: GatewayMap,
): Array<[string, PaymentGateway]> {
    if (typeof gateways !== 'object' || gateways === null) {
        throw new PaynestValidationError(
            'Pass gateways as an object, for example { zibal: new ZibalGateway(...) }',
        );
    }

    const entries = Object.entries(gateways);

    if (entries.length === 0) {
        throw new PaynestValidationError('Register at least one gateway');
    }

    for (const [name, gateway] of entries) {
        if (!GATEWAY_NAME.test(name)) {
            throw new PaynestValidationError(
                `Gateway name "${name}" must start with a letter and use only letters, digits, "-" or "_"`,
            );
        }

        if (!(gateway instanceof PaymentGateway)) {
            throw new PaynestValidationError(
                `Gateway "${name}" is not a Paynest gateway instance`,
            );
        }
    }

    return entries;
}
