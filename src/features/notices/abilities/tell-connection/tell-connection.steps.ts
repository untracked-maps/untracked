import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { from, lastValueFrom, type ObservedValueOf } from 'rxjs';
import { tellConnection } from './domain/tell-connection';

type Connection = ObservedValueOf<ReturnType<ReturnType<typeof tellConnection>>>;

type ConnectionWorld = World & {
  states: readonly boolean[];
};

const toldLast = ({ states }: ConnectionWorld): Promise<Connection | undefined> =>
  lastValueFrom(tellConnection({ online: () => from(states) })(), { defaultValue: undefined });

Given('the visitor uses the app with a connection', function theVisitorIsConnected(this: ConnectionWorld) {
  this.states = [true];
});

Given('the visitor uses the app without a connection', function theVisitorHasNoConnection(this: ConnectionWorld) {
  this.states = [false];
});

When('the connection leaves', function theConnectionLeaves(this: ConnectionWorld) {
  this.states = [...this.states, false];
});

When('the connection returns', function theConnectionReturns(this: ConnectionWorld) {
  this.states = [...this.states, true];
});

Then('the visitor is told that the connection is {word}', async function theVisitorIsTold(this: ConnectionWorld, told: string) {
  assert.equal(await toldLast(this), told);
});

Then('the visitor is told nothing about the connection', async function theVisitorIsToldNothing(this: ConnectionWorld) {
  assert.equal(await toldLast(this), undefined);
});
