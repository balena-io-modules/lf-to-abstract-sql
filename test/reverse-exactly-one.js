const { expect } = require('chai');
const typeVocab = require('fs').readFileSync(
	require.resolve('@balena/sbvr-types/Type.sbvr'),
);

const getField = (result, resourceName, fieldName) =>
	result.tables[resourceName].fields.find((f) => f.fieldName === fieldName);

const ruleTexts = (result) =>
	result.rules.map(
		(rule) => rule.find((part) => part[0] === 'StructuredEnglish')[1],
	);

// Each model is checked in isolation, so that the rules of one cannot affect another
const model = function (title, se, check) {
	describe(title, function () {
		const test = require('./test')(typeVocab);
		test({
			se,
			matches: (result) => {
				check(result);
				return true;
			},
		});
	});
};

describe('exactly one in the reverse direction of a fact type', function () {
	model(
		'of a term, when the fact type is a foreign key',
		`
Term: pilot
Term: licence
Fact type: pilot has licence
	Synonymous Form: licence is of pilot
	Necessity: each pilot has at most one licence.
	Necessity: each licence is of exactly one pilot.`,
		(result) => {
			// The unique index enforces the `at most one` part
			expect(getField(result, 'pilot', 'licence')).to.include({
				dataType: 'ForeignKey',
				index: 'UNIQUE',
			});
			// And the rule is kept to enforce the `at least one` part
			expect(ruleTexts(result)).to.deep.equal([
				'It is necessary that each licence is of exactly one pilot.',
			]);
		},
	);

	model(
		'of a term, when the fact type is a link table',
		`
Term: pilot
Term: licence
Fact type: pilot has licence
	Synonymous Form: licence is of pilot
	Necessity: each licence is of exactly one pilot.`,
		(result) => {
			expect(getField(result, 'pilot-has-licence', 'licence')).to.include({
				dataType: 'ForeignKey',
				index: 'UNIQUE',
			});
			expect(ruleTexts(result)).to.deep.equal([
				'It is necessary that each licence is of exactly one pilot.',
			]);
		},
	);

	model(
		'of a primitive',
		`
Term: handle
	Concept Type: Short Text (Type)
Term: organization
Fact type: organization has handle
	Synonymous Form: handle is of organization
	Necessity: each organization has exactly one handle.
	Necessity: each handle is of exactly one organization.`,
		(result) => {
			expect(getField(result, 'organization', 'handle')).to.include({
				dataType: 'Short Text',
				required: true,
				index: 'UNIQUE',
			});
			// A primitive only exists as the attribute, so the unique index is all that is needed
			expect(result.rules).to.deep.equal([]);
		},
	);
});
