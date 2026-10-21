const { expect } = require('chai');
const typeVocab = require('fs').readFileSync(
	require.resolve('@balena/sbvr-types/Type.sbvr'),
);

const expectError = (message) => (e) => {
	expect(e).to.be.an.instanceOf(Error);
	expect(e.message).to.equal(message);
};

describe('errors', function () {
	describe('a rule using a fact type between primitives that has no native fact type', function () {
		const test = require('./test')(typeVocab);
		test({
			se: `
Term: name
	Concept Type: Short Text (Type)
Term: nickname
	Concept Type: Short Text (Type)
Term: pilot
Fact type: pilot has name
	Necessity: each pilot has at most one name.
Fact type: pilot has nickname
	Necessity: each pilot has at most one nickname.
Fact type: name is short for nickname`,
			matches: () => true,
		});
		test(
			'Rule: It is necessary that each pilot that has a name that is short for a nickname that the pilot has, has a name.',
			expectError(
				'Unable to use "name is short for nickname" as there is no native fact type for it',
			),
		);
	});

	describe('a reference type on a fact type that is not a foreign key', function () {
		const test = require('./test')();
		test({
			se: `
Term: pilot
Term: plane`,
			matches: () => true,
		});
		test(
			'Fact type: pilot is experienced\n\tReference Type: informative',
			expectError(
				'Reference Type can only be used on a fact type that is a foreign key, which "pilot is experienced" is not',
			),
		);
		test(
			'Fact type: pilot can fly plane\n\tReference Type: informative',
			expectError(
				'Reference Type can only be used on a fact type that is a foreign key, which "pilot can fly plane" is not',
			),
		);
	});
});
