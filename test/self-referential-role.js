const test = require('./test')();
const { expect } = require('chai');
const {
	TableSpace,
	term,
	numberedTerms,
	verb,
	factType,
	termForm,
} = require('./sbvr-helper');
const { Table, attribute } = TableSpace();

const gadget = term('gadget');
const label = term('label');
const assignment = term('assignment');
const [, gadget1, gadget2] = numberedTerms(gadget, 3);

describe('self-referential ternary role resolution', function () {
	// Term: gadget
	test(Table(gadget));
	// Term: label
	test(Table(label));
	// Fact type: gadget1 assigns label to gadget2
	// 	Term Form: assignment
	test(Table(factType(gadget1, verb('assigns'), label, verb('to'), gadget2)));
	test(attribute(termForm(assignment)));
	// Fact type: gadget is active
	test(Table(factType(gadget, verb('is active'))));

	test({
		se: '-- a repeated role must not create a duplicate `has` entry that clobbers the earlier role',
		matches: (result) => {
			const relationships =
				result.relationships['gadget-assigns-label-to-gadget'];
			// The first role ("gadget", the one that "assigns") owns the automatic `has` entry.
			expect(relationships.gadget.$).to.deep.equal([
				'gadget',
				['gadget', 'id'],
			]);
			// The second role (also "gadget", the "to" object) stays reachable through its own
			// verb-qualified path instead of clobbering the first role's `has` entry.
			expect(relationships.to.gadget.$).to.deep.equal([
				'to-gadget',
				['gadget', 'id'],
			]);
			return true;
		},
	});

	test({
		se: 'Rule: It is necessary that each gadget1 that assigns a label to a gadget2, is active',
		matches: (result) => {
			const lastRule = result.rules[result.rules.length - 1];
			const linkTableAlias = 'gadget.0-assigns-label.1-to-gadget.2';

			// The bound "gadget1" role is the one the rule actually asserts something about,
			// so it must join through the first role's plain "gadget" field, not through the
			// second role's "to-gadget" field.
			expect(JSON.stringify(lastRule)).to.include(
				JSON.stringify([
					'Equals',
					['ReferencedField', linkTableAlias, 'gadget'],
					['ReferencedField', 'gadget.0', 'id'],
				]),
			);
			expect(JSON.stringify(lastRule)).to.not.include(
				JSON.stringify([
					'Equals',
					['ReferencedField', linkTableAlias, 'to-gadget'],
					['ReferencedField', 'gadget.0', 'id'],
				]),
			);
			// And the "gadget2" role must join through its own "to-gadget" field, otherwise both
			// roles share the "gadget" field and the rule only ever sees gadgets assigning to themselves
			expect(JSON.stringify(lastRule)).to.include(
				JSON.stringify([
					'Equals',
					['ReferencedField', linkTableAlias, 'to-gadget'],
					['ReferencedField', 'gadget.2', 'id'],
				]),
			);
			expect(JSON.stringify(lastRule)).to.not.include(
				JSON.stringify([
					'Equals',
					['ReferencedField', linkTableAlias, 'gadget'],
					['ReferencedField', 'gadget.2', 'id'],
				]),
			);
			return true;
		},
	});
});

describe('self-referential binary role resolution', function () {
	const binaryTest = require('./test')();
	const { Table: BinaryTable } = TableSpace();
	const person = term('person');
	const [, person1, person2] = numberedTerms(person, 3);

	// Term: person
	binaryTest(BinaryTable(person));
	// Fact type: person1 is parent of person2
	binaryTest(BinaryTable(factType(person1, verb('is parent of'), person2)));
	// Fact type: person is happy
	binaryTest(BinaryTable(factType(person, verb('is happy'))));

	binaryTest({
		se: 'Rule: It is necessary that each person2 that a person1 is parent of, is happy',
		matches: (result) => {
			const lastRule = result.rules[result.rules.length - 1];
			const linkTableAlias = 'person.1-is parent of-person.0';

			// The parent (person1) is in the first role, so joins through the plain "person" field
			expect(JSON.stringify(lastRule)).to.include(
				JSON.stringify([
					'Equals',
					['ReferencedField', linkTableAlias, 'person'],
					['ReferencedField', 'person.1', 'id'],
				]),
			);
			// The child (person2) is in the second role, so must join through "is parent of-person"
			expect(JSON.stringify(lastRule)).to.include(
				JSON.stringify([
					'Equals',
					['ReferencedField', linkTableAlias, 'is parent of-person'],
					['ReferencedField', 'person.0', 'id'],
				]),
			);
			expect(JSON.stringify(lastRule)).to.not.include(
				JSON.stringify([
					'Equals',
					['ReferencedField', linkTableAlias, 'person'],
					['ReferencedField', 'person.0', 'id'],
				]),
			);
			return true;
		},
	});
});
